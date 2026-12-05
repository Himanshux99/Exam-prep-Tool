"""Polls the jobs table, extracts page text and stores it. It never calls a model: user API keys stay out of it."""
import os
import time
from pathlib import Path

import cloudinary
import cloudinary.utils
import requests

from parse import parse

env_file = Path(__file__).with_name(".env")
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8").splitlines():
        name, sep, value = line.partition("=")
        if sep and not name.startswith("#"):
            os.environ.setdefault(name.strip(), value.strip())

REST = os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1"
KEY = os.environ["SUPABASE_SECRET_KEY"]
cloudinary.config(
    cloud_name=os.environ["CLOUDINARY_CLOUD_NAME"],
    api_key=os.environ["CLOUDINARY_API_KEY"],
    api_secret=os.environ["CLOUDINARY_API_SECRET"],
)
MAX_ATTEMPTS = 3
attempts = {}
session = requests.Session()
session.headers["apikey"] = KEY
# only legacy service_role keys are JWTs; new sb_secret_ keys must not be sent as a bearer token
if KEY.startswith("eyJ"):
    session.headers["Authorization"] = f"Bearer {KEY}"


def api(method, table, params=None, json=None, prefer="return=representation"):
    res = session.request(method, f"{REST}/{table}", params=params, json=json, headers={"Prefer": prefer}, timeout=60)
    res.raise_for_status()
    return res.json() if res.content else []


def download(doc):
    url = cloudinary.utils.private_download_url(
        doc["cloudinary_id"],
        "pdf" if doc["kind"] == "pdf" else "",
        resource_type="image" if doc["kind"] == "pdf" else "raw",
        type="private",
    )
    res = requests.get(url, timeout=120)
    # not raise_for_status: its message contains the signed URL
    if not res.ok:
        raise RuntimeError(f"download failed with status {res.status_code}")
    return res.content


def run(job):
    doc = api("GET", "documents", {"id": f"eq.{job['document_id']}"})[0]
    pages = parse(doc["kind"], download(doc))
    rows = [{**p, "document_id": doc["id"], "user_id": doc["user_id"]} for p in pages]
    for i in range(0, len(rows), 100):
        api("POST", "pages", {"on_conflict": "document_id,number"}, rows[i : i + 100], "resolution=merge-duplicates")


def poll():
    """Handles one queued job. Returns False when there is nothing to do."""
    queued = api("GET", "jobs", {"status": "eq.queued", "order": "created_at", "limit": 1})
    if not queued:
        return False
    # the status filter makes the claim atomic
    claimed = api("PATCH", "jobs", {"id": f"eq.{queued[0]['id']}", "status": "eq.queued"}, {"status": "processing"})
    if claimed:
        job = claimed[0]
        try:
            print("job", job["id"], "processing", flush=True)
            run(job)
            print("job", job["id"], "parsed", flush=True)
            result = {"status": "parsed", "error": None}
        except Exception as error:
            if isinstance(error, (requests.ConnectionError, requests.Timeout)):
                attempts[job["id"]] = attempts.get(job["id"], 0) + 1
                # main() requeues it; the limit stops one unreachable file from blocking the queue
                if attempts[job["id"]] < MAX_ATTEMPTS:
                    raise
            # connection errors quote the request URL, which for downloads is signed
            detail = "" if isinstance(error, requests.RequestException) else error
            print("job", job["id"], "failed:", type(error).__name__, detail)
            result = {"status": "failed", "error": "This file could not be read."}
        api("PATCH", "jobs", {"id": f"eq.{job['id']}"}, result)
    return True


def main():
    # shortcut: assumes a single worker; with several, requeue by age instead of requeueing everything on start.
    recovered = False
    while True:
        try:
            if not recovered:
                api("PATCH", "jobs", {"status": "eq.processing"}, {"status": "queued"})
                recovered = True
                print("worker connected, waiting for jobs", flush=True)
            if not poll():
                time.sleep(3)
        except requests.RequestException as error:
            res = error.response
            # status and body say what is wrong (missing table, bad key); the exception text would include the URL
            detail = f"{res.status_code} {res.text[:200]}" if res is not None else ""
            print("request failed, will retry:", type(error).__name__, detail)
            # a job may be left in "processing"
            recovered = False
            time.sleep(10)


if __name__ == "__main__":
    main()
