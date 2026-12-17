# SANAA AI CORE — Starter v0.1

A real, runnable foundation for a multi-model AI workspace with persistent memory, source-aware research, scheduled knowledge collection, evaluation records, and a guarded self-improvement workflow.

> This is a starter implementation, not a deployed service and not a trained frontier model. External services require your own credentials and billing. Autonomous changes are restricted to proposals/tests; production deployment and security-policy changes require an owner.

## Included
- FastAPI backend with health, chat, memory, learning-run, and improvement-proposal endpoints.
- SQLite for local development; PostgreSQL can be configured with `DATABASE_URL`.
- OpenAI Responses API adapter (optional; works in demo mode without a key).
- Knowledge entries retain source URLs and verification state. The starter does not claim a source is verified just because an LLM says so.
- Scheduled learning job (disabled unless `LEARNING_ENABLED=true`).
- Improvement proposals are recorded, evaluated against a simple gate, and never self-deployed.
- Minimal mobile-friendly dashboard.
- Docker Compose for local startup.

## Quick start (Android-friendly via GitHub Codespaces or a computer)
1. Copy `.env.example` to `.env` and set `OPENAI_API_KEY` if you want live model responses.
2. Run `docker compose up --build`.
3. API docs: http://localhost:8000/docs
4. Dashboard: http://localhost:3000

Without Docker:
- Backend: `cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && uvicorn app.main:app --reload`
- Frontend: `cd frontend && npm install && npm run dev`

## Important configuration
- `OPENAI_API_KEY`: optional for demo mode; keep it server-side only.
- `OPENAI_MODEL`: choose a model available to your API account.
- `DATABASE_URL`: defaults to local SQLite. For production use managed PostgreSQL.
- `LEARNING_ENABLED`: defaults false. Enable only after configuring topics, source policy, budget limits, and scheduler.
- `LEARNING_INTERVAL_HOURS`: defaults to 24.
- `MAX_LEARNING_TOPICS_PER_RUN`: defaults to 3.

## Current learning behavior
The learning worker can ask the configured model to research a topic using the Responses API web search tool, then stores a concise summary and returned citations. It marks records `needs_review`; independent source verification and human review are required before treating high-impact claims as trusted. Add a source allowlist and stronger verification pipeline before unattended production use.

## Safety model
- No arbitrary shell execution endpoint.
- No model-controlled deployment, secrets access, account access, or permission changes.
- Improvement agent creates proposals only. Tests must pass and an owner must approve deployment.
- Put any future code-execution worker in a separate, network-restricted disposable container.

## Production checklist
- Replace SQLite with managed PostgreSQL and enable backups/PITR.
- Add authentication (OIDC), per-user authorization, rate limits, audit logs, secret manager, and TLS.
- Add budget caps and provider-level usage alerts.
- Implement independent source validation, deduplication, expiry, and legal/source policy checks.
- Add evaluation datasets and regression tests before model/provider changes.
- Deploy backend, frontend, and scheduler as separate services.

## API endpoints
- `GET /health`
- `POST /api/chat`
- `POST /api/memory`
- `GET /api/memory`
- `POST /api/learning/run` (manual trigger)
- `GET /api/learning/runs`
- `POST /api/improvements/propose`
- `GET /api/improvements`
