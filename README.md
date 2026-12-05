# Exam Prep Teacher

`web/` is the Next.js app; `worker/` is the Python service that extracts text from uploads.

## Setup (once)

1. **Supabase:** create a project, run `web/supabase/migrations/0001_init.sql` in the SQL editor, enable Google under Authentication > Providers (it needs an OAuth client from Google Cloud Console with ` ` as an authorized redirect URI), and add `http://localhost:3000/auth/callback` under Authentication > URL Configuration > Redirect URLs.
2. **Cloudinary:** create an account and enable "PDF and ZIP files delivery" under Settings > Security.
3. Copy `web/.env.example` to `web/.env.local` and `worker/.env.example` to `worker/.env`, then fill them in.

## Run

```powershell
cd web; npm install; npm run dev
```

```powershell
cd worker; python -m venv .venv; .venv\Scripts\pip install -r requirements.txt; .venv\Scripts\python worker.py
```

## Check

`npm test`, `npm run typecheck` and `npm run lint` in `web/`; `.venv\Scripts\python -m unittest` in `worker/`.
