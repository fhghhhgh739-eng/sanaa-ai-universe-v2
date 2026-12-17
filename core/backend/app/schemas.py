from pydantic import BaseModel, Field, HttpUrl
from typing import Optional

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)

class MemoryCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    content: str = Field(min_length=1, max_length=30000)
    source_url: Optional[str] = None
    category: str = "general"

class ProposalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    rationale: str = Field(min_length=1, max_length=10000)
    test_plan: str = Field(min_length=1, max_length=10000)

class EditorPlanRequest(BaseModel):
    project_name: str = Field(default="SANAA Highlight", min_length=1, max_length=120)
    footage_seconds: int = Field(ge=5, le=3600)
    platform: str = Field(default="shorts", pattern="^(shorts|youtube|landscape)$")
    style: str = Field(default="gaming", pattern="^(gaming|cinematic|vlog|educational)$")
    music_bpm: int = Field(default=120, ge=40, le=240)
    notes: str = Field(default="", max_length=2000)


class EditorFeedbackRequest(BaseModel):
    project_name: str = Field(min_length=1, max_length=120)
    feedback: str = Field(min_length=3, max_length=5000)
    preferred_style: str = Field(default="gaming", pattern="^(gaming|cinematic|vlog|educational)$")
