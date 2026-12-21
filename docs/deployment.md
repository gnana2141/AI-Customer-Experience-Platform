# Running and deploying SolveMeld

## Verified local path

The provided development path uses uv-managed Python 3.12, Node.js 22+ and SQLite. It was exercised locally with Python 3.12 and Node 24. Frontend dependency installation uses `npm ci --ignore-scripts`; the browser runtime is installed explicitly for tests.

From the repository root:

```bash
uv sync --frozen
npm --prefix frontend ci --ignore-scripts
uv run alembic upgrade head
uv run python -m scripts.setup_demo
```

Then run these in separate terminals:

```bash
uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
npm --prefix frontend run dev
```

Or use `./scripts/dev.sh`. The script does not source `.env` as shell code. Export any local overrides in your terminal; Compose reads `.env` separately. Setup preserves an initialized workspace and does not reset its passwords or transactions.

Generated credentials are in `.demo-credentials.json` and must stay local. If the credential file is lost, use a new isolated demo database, migrate and seed it; this is not a production account-recovery mechanism. Example with a new filename (choose one not already used):

```bash
export DATABASE_URL=sqlite:///./solvemeld-fresh-demo.db
uv run alembic upgrade head
uv run python -m scripts.setup_demo
uv run uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

The newly generated credential file corresponds to the new database. Existing databases are untouched. Do not delete an existing database to restart a demo unless its data is deliberately disposable.

## Environment variables

| Variable | Default / purpose |
|---|---|
| `DATABASE_URL` | `sqlite:///./solvemeld.db`; PostgreSQL URLs normalize to psycopg |
| `SOLVEMELD_DEMO_MODE` | `true`; allows the fixed synthetic customer entry |
| `SOLVEMELD_SECURE_COOKIES` | `false` for local HTTP; set `true` for HTTPS on both services |
| `SOLVEMELD_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000`; exact browser origin allowlist |
| `SOLVEMELD_CREDENTIALS_PATH` | Local generated credential file; Docker uses its persistent private state volume |
| `BACKEND_URL` | `http://127.0.0.1:8000`; frontend server-side rewrite target, set at build time |
| `SOLVEMELD_NEXT_DIST` | Optional isolated Next.js output directory used by browser tests |

Never expose credentials through a `NEXT_PUBLIC_` environment variable. No paid model key is required or consumed in this version.

## Docker Compose (configuration supplied; not executed on the development host)

Docker was unavailable on the build host. These files are configuration, not deployment evidence.

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD` to a newly generated hexadecimal secret. Hex avoids URL-escaping ambiguity in the Compose connection string. Do not commit `.env`.
3. Run `docker compose config --quiet`, then `docker compose up --build`.
4. Open `http://127.0.0.1:3000`.
5. Retrieve generated staff credentials privately with `docker compose cp backend:/app/state/demo-credentials.json .demo-credentials.json` and restrict the copied file to owner access (`chmod 600 .demo-credentials.json`).

The database is not published to the host. The frontend binds only to host loopback. The backend and frontend containers run as non-root users. PostgreSQL state and generated credential state use separate named volumes. Removing those volumes is destructive and is not part of ordinary startup.

After first deployment, run the full workflow against PostgreSQL and verify retries/concurrent decisions before relying on it. CI includes the same backend suite against PostgreSQL, but a configured CI job is not evidence of a successful run.

## Vercel deployment

Create two projects from this repository. For the API, use the repository root and the FastAPI preset. The root `app.py` exports the application and `requirements.txt` supplies Python dependencies. Set `DATABASE_URL` to a PostgreSQL connection string. For Supabase, use the shared transaction pooler on port 6543 with SSL. Run migrations and seed synthetic data separately before serving requests.

Set `SOLVEMELD_SECURE_COOKIES=true` and `SOLVEMELD_ALLOWED_ORIGINS` to the exact frontend HTTPS origin on the API project. Enable `SOLVEMELD_DEMO_MODE=true` only for a synthetic demo. For the Next.js project, set the root directory to `frontend` and `BACKEND_URL` to the API HTTPS URL before building. Check `/api/health` through the frontend after deployment. Keep database and account credentials private.

### Other hosting options

The frontend is a standard Next.js application with a server-side backend rewrite. Vercel supports Next.js projects; select `frontend/` as the project root and set its build-time `BACKEND_URL` to the HTTPS API endpoint. Set the secure-cookie flag on both components and restrict backend allowed origins to the actual frontend URL. A rebuild is required if the rewrite target changes. See [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).

FastAPI can run as a Python web service on Render. Use the repository root, Python 3.12, an installation step that provides uv followed by `uv sync --frozen --no-dev`, and start with `.venv/bin/uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`. Supply a persistent PostgreSQL URL and run migrations once before serving traffic. Render's documented FastAPI process binds to `0.0.0.0` and the supplied port. See [Render's FastAPI guide](https://render.com/docs/deploy-fastapi).

These are compatibility instructions, not a deployed environment or validated Render Blueprint. No cloud resources, billable plans, domains or public services were created.

For a hosted synthetic demo, decide access controls first. For anything beyond that, disable the fixed customer entry, replace synthetic-account provisioning, use HTTPS, address the SECURITY.md gaps, restrict backend exposure, and test backup/restore and incident procedures. This implementation intentionally does not present itself as production-ready.

## Troubleshooting

- **401:** use the password generated for this database; sessions expire after eight hours.
- **403 on writes:** confirm the exact frontend origin is allowlisted and the custom request header is present. Support agents cannot decide refunds.
- **409 refund decision:** another decision or refund already exists. Inspect the ledger; do not force another execution.
- **No staff password file after existing-data setup:** setup preserves existing accounts. Recover the original private file or use a new isolated demo database.
- **API unavailable:** confirm migrations and backend startup, then open `/api/health` through the frontend.
- **Port conflict:** stop the process you started on 3000/8000, or choose new ports and update backend rewrite and origin configuration together.
