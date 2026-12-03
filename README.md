# RoboCode

RoboCode is a robotics coding practice platform: Python challenges, an editor, isolated test execution, Supabase accounts, and progress tracking. The Next.js app is deployable on Vercel. The FastAPI judge is a separate service and should run on an isolated Docker host.

## Features

- 20 robotics problems across transformations, kinematics, Jacobians, dynamics, control, planning, and state estimation.
- Search and category/difficulty filters, completion-friendly dashboard, profile, achievements, and responsive challenge workspaces.
- Monaco Python editor with public examples, run results, hidden submission tests, time limits, and bounded output.
- Supabase Auth and PostgreSQL schema with Row Level Security. The service records verified submissions and awards XP/streaks server-side.
- Container execution defaults to a new unprivileged container with no network, a read-only root filesystem, 128 MB memory, 0.5 CPU, 32 processes, a 5-second timeout, and no Linux capabilities.
- The judge limits each IP to 30 runs per minute and caps concurrent executions at four per API process.

## Local development

Requirements: Node.js 20+, npm, Docker Desktop or Docker Engine, and a Supabase project (local Supabase is also suitable).

1. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and anon key. Keep `SUPABASE_SERVICE_ROLE_KEY` server-side; never prefix it with `NEXT_PUBLIC_`.
2. Apply `supabase/migrations/202612030001_initial_schema.sql`, then `supabase/seed.sql` using the Supabase SQL editor or your database migration tool.
3. Build the restricted Python image:

   ```sh
   docker build -t robocode-python-runner:latest -f runner/Dockerfile runner
   ```

4. Start the judge API. From the repository root, Compose reads `.env.local` and passes only the server-side Supabase values to the API:

   ```sh
   docker compose --env-file .env.local -f runner/docker-compose.yml up --build
   ```

5. In another terminal, install and start Next.js:

   ```sh
   npm install
   npm run lint
   npm run dev
   ```

The app is at `http://localhost:3000`; the judge health check is `http://localhost:8000/health`. Users can run public tests without an account. Submitting, saving XP, and recording progress require a confirmed Supabase account. In Supabase Auth settings, allow `http://localhost:3000/auth` as a redirect URL and configure email delivery.

### Local-only runner fallback

If Docker is not configured, start the API directly with `RUNNER_MODE=local-dev` and bind it to loopback:

```sh
cd runner
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
RUNNER_MODE=local-dev CORS_ORIGINS=http://localhost:3000 uvicorn main:app --host 127.0.0.1 --port 8000
```

This mode executes submitted Python inside the API process environment. Use it only with trusted code on a developer machine; never deploy it or expose it to a network. The UI labels local-dev responses.

## Environment variables

| Variable | Used by | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Next.js browser/middleware | Yes for auth | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Next.js browser/middleware | Yes for auth | Public anon/publishable key; RLS protects data. |
| `NEXT_PUBLIC_RUNNER_URL` | Next.js browser | Yes to run challenges | Public HTTPS base URL for the FastAPI judge. Defaults to `http://localhost:8000`. |
| `SUPABASE_URL` | FastAPI | Yes to submit | Supabase project URL used for session validation and database writes. |
| `SUPABASE_ANON_KEY` | FastAPI | Yes to submit | Public key used only to validate user access tokens. |
| `SUPABASE_SERVICE_ROLE_KEY` | FastAPI only | Yes to submit | Private database credential used by the judge RPC. Never put this in frontend or Vercel browser variables. |
| `RUNNER_MODE` | FastAPI | No | `container` (default, required for deployment) or `local-dev` (trusted local code only). |
| `RUNNER_IMAGE` | FastAPI | No | Prebuilt isolated image name; defaults to `robocode-python-runner:latest`. |
| `RUNNER_TIMEOUT_SECONDS` | FastAPI | No | Per execution limit, clamped to 1–15 seconds; defaults to 5. |
| `RUNNER_MEMORY_LIMIT` | FastAPI | No | Docker memory limit; defaults to `128m`. |
| `CORS_ORIGINS` | FastAPI | No | Comma-separated exact allowed frontend origins. Set to the deployed site origin in production. |

## Deploy

### Frontend

Import the repository into Vercel. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_RUNNER_URL` in the Vercel project. Apply the database migration and seed before accepting users. Add your production `/auth` URL to Supabase's allowed redirect URLs.

### Judge service

Build the API image with `runner/Dockerfile.api` and run it on a dedicated Linux host that has Docker Engine available. Build `runner/Dockerfile` as `robocode-python-runner:latest` on that host. `runner/docker-compose.yml` mounts the host Docker socket into the API container; keep this host separate from application/database hosts, firewall the API to the public frontend as appropriate, terminate HTTPS at a trusted proxy, set exact `CORS_ORIGINS`, and use secrets for Supabase credentials. Do not set `RUNNER_MODE=local-dev` in a deployment.

The execution boundary uses Docker's standard isolation and resource flags; public multi-tenant production should add a stronger sandbox runtime such as gVisor/Kata/Firecracker, per-account rate limits, distributed abuse controls, monitoring, and an isolated runner pool. The included IP throttling is in-memory and per API process. The Docker host is security-sensitive because the API talks to its daemon. The included configuration is a deployable MVP setup, not a claim that a shared general-purpose Docker host is a hardened hostile-code service.

## Data and trust boundaries

- Public challenge metadata and public tests are served by FastAPI. Hidden test inputs are anonymized in results; expected values and reference solutions stay in `runner/challenges.py` and are not returned by an endpoint.
- The execution image contains Python only, not the API source, challenge registry, database keys, or network access.
- `record_judged_submission` is executable only by Supabase `service_role`. The API validates the caller's Supabase access token before running a submitted test set and invokes that database function after judging.
- Public/demo counts and acceptance rates in the interface are illustrative. Signed-in progress, XP, streaks, and achievements are based on judged submissions.

## Project layout

```text
src/app/                 Next.js App Router pages
src/components/          Reusable navigation, editor, progress, and UI components
src/lib/challenges.ts    Public challenge descriptions and starter code
runner/main.py           FastAPI execution API and Supabase integration
runner/challenges.py     Private test registry and reference implementations
runner/Dockerfile        Minimal unprivileged execution image
supabase/migrations/     PostgreSQL schema, RLS, triggers, and judge RPC
supabase/seed.sql        Initial 20 challenge records
```
