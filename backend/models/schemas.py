from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid


class ActionItem(BaseModel):
    item_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task: str
    owner: Optional[str] = None
    deadline: Optional[str] = None
    source_sentence: str
    source_line: int = 0
    confidence: float = 0.0
    category: str = "task"  # task | decision | follow_up | commitment
    context: Optional[str] = None
    context_source: Optional[str] = None


class PolicyFlag(BaseModel):
    flag_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task: str
    owner: Optional[str] = None
    deadline: Optional[str] = None
    source_sentence: str = ""
    source_line: int = 0
    confidence: float = 0.0
    category: str = "task"
    context: Optional[str] = None
    context_source: Optional[str] = None
    compliant: bool = True
    flag: Optional[str] = None
    policy_reference: Optional[str] = None
    severity: str = "none"  # critical | warning | info | none


class Contradiction(BaseModel):
    contradiction_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    current_task: str
    conflicting_session_id: Optional[str] = None
    conflicting_task: Optional[str] = None
    explanation: str


class AuditEntry(BaseModel):
    agent: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    action: str
    detail: str


class SpeakerSentiment(BaseModel):
    speaker: str
    excitement: int
    tension: int
    summary: str


class PipelineResult(BaseModel):
    session_id: str
    session_name: str
    meeting_summary: str
    action_items: List[PolicyFlag]  # PolicyFlag extends ActionItem with compliance
    policy_flags: List[PolicyFlag]
    contradictions: List[Contradiction]
    email_draft: str
    audit_trail: List[AuditEntry]
    speaker_sentiments: List[SpeakerSentiment] = []


class UploadResponse(BaseModel):
    file_id: str
    filename: str
    status: str
    chunks_created: Optional[int] = None
    word_count: Optional[int] = None
    collection: Optional[str] = None


class PipelineStatus(BaseModel):
    session_id: str
    status: str  # running | completed | failed
    current_agent: str
    agents_completed: List[str]
    agents_pending: List[str]
    progress_pct: int


class PipelineRunRequest(BaseModel):
    transcript_id: str
    session_name: str


class PipelineSyncRequest(BaseModel):
    transcript_text: str
    session_name: str


class ActionItemUpdate(BaseModel):
    task: Optional[str] = None
    owner: Optional[str] = None
    deadline: Optional[str] = None


class BertScoreRequest(BaseModel):
    session_id: str
    reference_summary: str


class BertScoreResponse(BaseModel):
    precision: float
    recall: float
    f1: float


class SessionSummary(BaseModel):
    session_id: str
    session_name: str
    created_at: datetime
    status: str
    action_item_count: int
    flag_count: int = 0


class DocumentMeta(BaseModel):
    file_id: str
    filename: str
    doc_type: str
    uploaded_at: datetime
    chunk_count: int


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    file_id: str
    message: str
    history: List[ChatMessage] = []


class ChatResponse(BaseModel):
    answer: str
    sources: List[str]

