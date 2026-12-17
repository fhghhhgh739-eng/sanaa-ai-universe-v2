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
