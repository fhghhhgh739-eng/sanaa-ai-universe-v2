# SANAA AI ULTIMATE — v0.4.0

A single-workspace foundation for an Arabic-first AI assistant, knowledge store, learning workflows, and a video-editing workspace.

## What is implemented
- FastAPI backend with chat adapter, knowledge storage, learning-run records, and improvement proposals.
- Next.js responsive dashboard with assistant, academy catalog, memory, learning, evolution, security, settings, and editor workspace.
- Editing-plan generator (EDL-like JSON) using project metadata, style presets, and approximate beat-aligned cut lengths.
- **Actual single-clip video processing via FFmpeg**: upload MP4/MOV/M4V/WebM/MKV up to 250 MB, normalize to MP4, encode H.264/AAC, and crop/pad to 1080x1920 (9:16) or 1920x1080 (16:9). Maximum rendered duration is 10 minutes.
- `/api/editor/capabilities` reports whether FFmpeg/FFprobe are available.
- `/api/editor/render` accepts multipart form fields `file` and `aspect_ratio` and returns an MP4 download.
- Editing feedback is saved as review-needed knowledge; it does not retrain model weights.

## Important limits
This is **not yet an automatic AI montage editor**. The renderer currently reformats one clip; it does not detect highlights, select semantic scenes, generate captions, perform multi-clip storytelling, or learn model weights from feedback. The editing plan is a suggested timeline, not a claim that the uploaded video was analyzed. No background cloud service is running merely because this source code exists.

## Run locally
Requirements: Python 3.12+, Node.js 20+, FFmpeg + FFprobe.

```bash
cd backend
python -m venv .venv
# activate the environment, then:
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

In another terminal:

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

For Android-only use, deploy the backend and frontend to a cloud host; `localhost` on a phone points to the phone itself, not a remote server. Configure `NEXT_PUBLIC_API_URL` to the deployed API URL.

## Docker
`docker-compose.yml` builds the backend image. The backend Dockerfile installs FFmpeg. Set environment variables through a private `.env` file; never commit API keys.

## Production checklist — not completed
- Authentication, owner-only access, rate limiting, and per-user storage quotas.
- HTTPS, strict CORS, secrets management, backups, and audit logging.
- Durable object storage for uploads/exports and background job queue.
- Sandboxed media processing, malware scanning, and retention/deletion policy.
- Real video understanding (frame sampling + vision model), speech transcription, scene/highlight detection, captions, and multi-clip timeline generation.
- Evaluation datasets and regression tests for editing quality.

Do not expose the API publicly until the production checklist is addressed. FFmpeg runs as a server subprocess and must be isolated and resource-limited in a public deployment.

## Safe evolution engine (v0.5)

- `GET /api/evolution/status` reports a read-only project health evaluation.
- `POST /api/evolution/run` runs the same deterministic evaluation and returns prioritized next steps.
- The current engine is advisory-only: it does not train model weights, edit source files, execute generated code, or deploy releases.
- Future autonomous changes must be gated by owner approval, isolated tests, versioned backups, and rollback.

## Evolution evaluator (v0.6)

The read-only evolution cycle is available at:

- `GET /api/evolution/status`
- `POST /api/evolution/run`

It checks core backend/frontend files, test presence, container/dependency manifests,
operator documentation, and the known placeholder application-secret setting. The
report includes a score, per-check severity, recommendations, and explicit limitations.
This is a repository health assessment only: it does not train model weights, edit
source code, run generated code, or deploy releases. Keep public write endpoints behind
authentication and configure production secrets outside source control.
