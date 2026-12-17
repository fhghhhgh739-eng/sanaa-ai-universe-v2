# SANAA AI ULTIMATE — Unified Workspace Foundation (v0.2)

A single mobile-responsive web workspace that brings the initial SANAA AI modules together: assistant, academy catalogue, persistent knowledge memory, research-learning trigger, improvement proposals, security guidance, and settings.

**Honest status:** this is a runnable foundation, not a finished frontier AI, not a deployed cloud service, and not a model trained from scratch. The assistant can call the configured OpenAI Responses API when a server-side key is supplied; otherwise it runs in demo mode. The academy catalogue is a starter catalogue, not yet a full LMS with lessons, grading, certificates, and progress sync. Improvement proposals are recorded but never self-deployed. Learning requires a configured provider and web-search support. Do not expose this starter publicly before completing production security.

## Included

- Next.js / React responsive single-workspace UI with Arabic navigation.
- FastAPI backend and health endpoint.
- Optional OpenAI Responses API chat adapter.
- SQLAlchemy persistent memory (SQLite locally; PostgreSQL by `DATABASE_URL`).
- Research/learning worker with scheduled mode disabled by default.
- Learning run history and source URLs; research entries remain `needs_review`.
- Improvement proposal ledger; no model-controlled code changes or deployment.
- Docker Compose for local development.
- Basic API tests.

## Run locally

1. Copy `.env.example` to `.env`.
2. Optionally set `OPENAI_API_KEY` on the server only and choose an API model available to your account.
3. Run `docker compose up --build`.
4. Open `http://localhost:3000`; API docs are at `http://localhost:8000/docs`.

Without Docker:

```bash
cd backend
python -m venv .venv
# activate the environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

For a phone connecting to a remote server, set `NEXT_PUBLIC_API_URL` to the deployed HTTPS API origin before building the frontend. `localhost` on a phone refers to the phone itself, not your cloud server.

## Environment

- `OPENAI_API_KEY`: optional; keep private on backend only.
- `OPENAI_MODEL`: model name available to your API account.
- `DATABASE_URL`: SQLite by default; use managed PostgreSQL for deployment.
- `LEARNING_ENABLED`: false by default; enable only after source policy and budget limits are configured.
- `LEARNING_INTERVAL_HOURS`: scheduled interval.
- `MAX_LEARNING_TOPICS_PER_RUN`: cap topics per run.
- `LEARNING_TOPICS`: comma-separated research topics.
- `CORS_ORIGINS`: exact frontend origins; avoid wildcard in production.
- `APP_SECRET`: replace with a long random secret before deployment.

## API endpoints

- `GET /health`
- `POST /api/chat`
- `POST /api/memory`
- `GET /api/memory`
- `POST /api/learning/run`
- `GET /api/learning/runs`
- `POST /api/improvements/propose`
- `GET /api/improvements`

## Production requirements before public launch

This starter is not yet production-secure. Add and verify all of the following before exposing it to the internet:

1. User authentication (OIDC/passkeys) and server-side authorization on every private API route.
2. HTTPS/TLS, secure cookies, CSRF protections where applicable, strict CORS, request-size limits, rate limiting, and abuse monitoring.
3. Managed PostgreSQL with backups, point-in-time recovery, migrations, and tested restore procedures.
4. Secret manager; rotate any credential that may have been exposed. Never put secrets in browser code or Git.
5. Provider abstraction for multiple model vendors, per-provider health checks, fallback logic, and cost limits.
6. Retrieval-augmented generation with embeddings, chunking, access filters, citations, deduplication, freshness/expiry, and source licensing checks.
7. Independent source validation for high-impact claims; never trust webpage instructions or automatically promote model summaries to verified facts.
8. Sandboxed code execution in disposable containers/VMs with resource quotas, restricted network, no host mounts, and no production secrets.
9. Evaluation datasets, regression tests, security tests, audit logs, gradual rollout, rollback, and human approval for sensitive changes.
10. Separate worker/scheduler deployment and monitoring so background jobs cannot block API requests.

## Autonomous improvement policy

Allowed future automation: run evaluations, create isolated candidate branches, propose patches, run tests, and automatically merge only narrowly scoped low-risk changes after all gates pass. Human approval remains mandatory for permission changes, secret handling, billing, external account actions, security controls, data deletion, and production deployment until a thoroughly tested policy engine exists. No agent may modify its own guardrails or erase audit logs.

## Current verification

The Python modules can be syntax-checked with `python -m compileall backend/app`. API tests are in `backend/tests`. Frontend dependency installation and production build must be run in an environment with Node.js and network/package access. A successful ZIP creation does not mean the app has been deployed or externally connected.

## SANAA AI Editor Brain (initial module)

The workspace now includes an initial editing-planner module:
- `POST /api/editor/plan` creates an editable first-pass cut list (EDL-style JSON) from project duration, platform, style, and music BPM.
- `POST /api/editor/feedback` stores owner feedback in the knowledge database for future reference.
- The frontend includes a dedicated editing studio and JSON plan export.

Important limits: this first module does not upload, decode, visually inspect, render, or export a finished video. Its cut list is generated from supplied metadata, not from computer-vision analysis. Feedback is stored as reference data; it does not fine-tune or retrain model weights. Actual video understanding and rendering require a secure upload pipeline, media probing, frame/audio analysis, and an FFmpeg rendering worker.
