import os
import unittest
from unittest import mock

import requests

for name in ("SUPABASE_URL", "SUPABASE_SECRET_KEY", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"):
    os.environ[name] = "test"

import worker


class Stop(BaseException):
    pass


class FakeJobs:
    """One job row behind the same calls the worker makes. `broken_saves` final status writes fail."""

    def __init__(self, broken_saves=0):
        self.status, self.broken_saves = "queued", broken_saves

    def __call__(self, method, table, params=None, json=None, prefer=None):
        wanted = params.get("status", "")
        matches = not wanted or wanted == f"eq.{self.status}"
        if method == "PATCH":
            if json["status"] in ("parsed", "failed") and self.broken_saves:
                self.broken_saves -= 1
                raise requests.ConnectionError()
            if matches:
                self.status = json["status"]
        return [{"id": "j"}] if matches else []


class WorkerTest(unittest.TestCase):
    def drive(self, jobs, run):
        # sleeping on an empty queue ends the endless loop; the 10 s error back-off does not
        def sleep(seconds):
            if seconds == 3:
                raise Stop

        worker.attempts.clear()
        with mock.patch.object(worker, "api", jobs), mock.patch.object(worker, "run", run), mock.patch.object(worker.time, "sleep", sleep):
            with self.assertRaises(Stop):
                worker.main()

    def test_failed_status_save_requeues_the_job(self):
        jobs, run = FakeJobs(broken_saves=1), mock.Mock()
        self.drive(jobs, run)
        self.assertEqual((jobs.status, run.call_count), ("parsed", 2))

    def test_connection_errors_retry_then_give_up(self):
        jobs, run = FakeJobs(), mock.Mock(side_effect=requests.ConnectionError())
        self.drive(jobs, run)
        self.assertEqual((jobs.status, run.call_count), ("failed", worker.MAX_ATTEMPTS))

    def test_one_dropped_connection_does_not_fail_the_file(self):
        jobs, run = FakeJobs(), mock.Mock(side_effect=[requests.Timeout(), None])
        self.drive(jobs, run)
        self.assertEqual(jobs.status, "parsed")

    def test_unreadable_file_fails_at_once(self):
        jobs, run = FakeJobs(), mock.Mock(side_effect=ValueError("bad"))
        self.drive(jobs, run)
        self.assertEqual((jobs.status, run.call_count), ("failed", 1))


if __name__ == "__main__":
    unittest.main()
