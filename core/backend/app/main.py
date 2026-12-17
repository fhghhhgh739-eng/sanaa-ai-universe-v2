from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pathlib import Path
import tempfile
import uuid
import shutil
from sqlalchemy import select
from apscheduler.schedulers.background import BackgroundScheduler
from .config import settings
from .db import Base, engine, get_db, SessionLocal
from .models import Knowledge, LearningRun, ImprovementProposal
from .schemas import ChatRequest, MemoryCreate, ProposalCreate
from .ai import answer
from .learning import run_learning
from .schemas import EditorPlanRequest, EditorFeedbackRequest
from .editor import build_edit_plan
from .editor_render import render_video, RenderError, MAX_UPLOAD_BYTES, ALLOWED_SUFFIXES, ffmpeg_available
from .evolution import evaluate_project

scheduler = BackgroundScheduler(timezone="UTC")

def scheduled_learning():
    with SessionLocal() as db:
        run_learning(db)

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if settings.learning_enabled:
        scheduler.add_job(scheduled_learning, "interval", hours=max(1, settings.learning_interval_hours), id="learning", replace_existing=True)
        scheduler.start()
    yield
    if scheduler.running: scheduler.shutdown(wait=False)

app = FastAPI(title="SANAA AI CORE", version="0.4.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in settings.cors_origins.split(",")], allow_credentials=True, allow_methods=["GET", "POST"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status": "ok", "service": "SANAA AI CORE", "mode": "live" if settings.openai_api_key else "demo", "scheduled_learning": settings.learning_enabled}

@app.post("/api/chat")
def chat(payload: ChatRequest):
    try:
        text, model = answer(payload.message)
        return {"answer": text, "model": model}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Model provider error: {type(exc).__name__}")

@app.post("/api/memory")
def create_memory(payload: MemoryCreate, db: Session = Depends(get_db)):
    item = Knowledge(title=payload.title, content=payload.content, source_url=payload.source_url, category=payload.category, verification_status="needs_review")
    db.add(item); db.commit(); db.refresh(item)
    return {"id": item.id, "title": item.title, "verification_status": item.verification_status}

@app.get("/api/memory")
def list_memory(limit: int = 50, db: Session = Depends(get_db)):
    rows = db.scalars(select(Knowledge).order_by(Knowledge.created_at.desc()).limit(min(max(limit, 1), 200))).all()
    return [{"id": x.id, "title": x.title, "content": x.content, "source_url": x.source_url, "category": x.category, "verification_status": x.verification_status, "created_at": x.created_at.isoformat()} for x in rows]

@app.post("/api/learning/run")
def trigger_learning(db: Session = Depends(get_db)):
    return run_learning(db)

@app.get("/api/learning/runs")
def learning_runs(db: Session = Depends(get_db)):
    rows = db.scalars(select(LearningRun).order_by(LearningRun.created_at.desc()).limit(50)).all()
    return [{"id": x.id, "status": x.status, "topics_count": x.topics_count, "saved_count": x.saved_count, "notes": x.notes, "created_at": x.created_at.isoformat()} for x in rows]

@app.post("/api/improvements/propose")
def propose_improvement(payload: ProposalCreate, db: Session = Depends(get_db)):
    item = ImprovementProposal(title=payload.title, rationale=payload.rationale, test_plan=payload.test_plan, status="proposed", approved_by_owner=False)
    db.add(item); db.commit(); db.refresh(item)
    return {"id": item.id, "status": item.status, "message": "Proposal recorded. No code was changed or deployed."}

@app.get("/api/improvements")
def list_improvements(db: Session = Depends(get_db)):
    rows = db.scalars(select(ImprovementProposal).order_by(ImprovementProposal.created_at.desc()).limit(50)).all()
    return [{"id": x.id, "title": x.title, "rationale": x.rationale, "test_plan": x.test_plan, "status": x.status, "approved_by_owner": x.approved_by_owner} for x in rows]


@app.post("/api/editor/plan")
def editor_plan(payload: EditorPlanRequest):
    """Create an editable first-pass edit decision list from project metadata."""
    return build_edit_plan(payload)


@app.post("/api/editor/feedback")
def editor_feedback(payload: EditorFeedbackRequest, db: Session = Depends(get_db)):
    item = Knowledge(title=f"Editing feedback: {payload.project_name}",
                     content=payload.feedback, category=f"editing_feedback:{payload.preferred_style}",
                     verification_status="needs_review")
    db.add(item); db.commit(); db.refresh(item)
    return {"id": item.id, "status": "saved_for_future_reference",
            "message": "Feedback saved as reference. It does not retrain model weights."}


@app.get("/api/editor/capabilities")
def editor_capabilities():
    return {"ffmpeg_available": ffmpeg_available(), "max_upload_bytes": MAX_UPLOAD_BYTES,
            "accepted_extensions": sorted(ALLOWED_SUFFIXES), "max_render_seconds": 600,
            "outputs": ["9:16", "16:9"]}

@app.post("/api/editor/render")
async def editor_render(file: UploadFile = File(...), aspect_ratio: str = Form("9:16")):
    """Render one uploaded clip to a normalized MP4. This is not multi-clip AI editing."""
    suffix = Path(file.filename or "video.mp4").suffix.lower()
    if suffix not in ALLOWED_SUFFIXES:
        raise HTTPException(status_code=415, detail="صيغة الفيديو غير مدعومة.")
    if aspect_ratio not in {"9:16", "16:9"}:
        raise HTTPException(status_code=422, detail="اختر 9:16 أو 16:9.")
    if not ffmpeg_available():
        raise HTTPException(status_code=503, detail="محرك FFmpeg غير مثبت على الخادم.")
    workdir = Path(tempfile.mkdtemp(prefix="sanaa-render-"))
    source = workdir / f"source{suffix}"
    target = workdir / "sanaa-export.mp4"
    size = 0
    try:
        with source.open("wb") as out:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="الحد الأقصى لحجم الفيديو 250 ميغابايت.")
                out.write(chunk)
        if size == 0:
            raise HTTPException(status_code=400, detail="الملف فارغ.")
        try:
            meta = render_video(source, target, aspect_ratio)
        except RenderError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        return FileResponse(target, media_type="video/mp4", filename="sanaa-ai-export.mp4",
                            headers={"X-SANAA-Render": "completed", "X-SANAA-Resolution": meta["resolution"]},
                            background=BackgroundTask(shutil.rmtree, workdir, ignore_errors=True))
    except Exception:
        shutil.rmtree(workdir, ignore_errors=True)
        raise
    finally:
        await file.close()


@app.get("/api/evolution/status")
def evolution_status():
    """Read-only project evaluation; it never modifies or deploys code."""
    return evaluate_project()

@app.post("/api/evolution/run")
def evolution_run():
    """Run one safe evaluation cycle and return actionable recommendations."""
    return evaluate_project()
