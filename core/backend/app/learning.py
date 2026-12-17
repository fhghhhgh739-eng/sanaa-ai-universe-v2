from sqlalchemy.orm import Session
from .config import settings
from .models import Knowledge, LearningRun
from .ai import research

def run_learning(db: Session) -> dict:
    topics = [x.strip() for x in settings.learning_topics.split(",") if x.strip()][:settings.max_learning_topics_per_run]
    run = LearningRun(status="running", topics_count=len(topics), notes="Source summaries are stored as needs_review; no automatic trust promotion.")
    db.add(run); db.commit(); db.refresh(run)
    saved = 0
    try:
        for topic in topics:
            summary, urls = research(topic)
            # No sources => do not store a false claim as researched knowledge.
            if not urls:
                continue
            db.add(Knowledge(title=topic, content=summary[:30000], source_url=urls[0], category="research", verification_status="needs_review"))
            saved += 1
        run.status = "completed" if saved else "completed_no_sources"
        run.saved_count = saved
        db.commit()
    except Exception as exc:
        run.status = "failed"
        run.notes = f"Run failed: {type(exc).__name__}: {str(exc)[:500]}"
        db.commit()
    return {"run_id": run.id, "status": run.status, "topics_count": run.topics_count, "saved_count": run.saved_count, "notes": run.notes}
