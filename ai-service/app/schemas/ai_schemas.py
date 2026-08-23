"""Pydantic schemas for all AI service endpoints."""
from typing import Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# /ai/ask
# ---------------------------------------------------------------------------

class AskDoubtRequest(BaseModel):
    question_text: str
    topic_id: Optional[str] = None
    topic_name: Optional[str] = None
    language: str = "ENGLISH"
    difficulty: str = "INTERMEDIATE"
    student_level: str = "GRADE_8"
    student_mastery: dict[str, float] = Field(default_factory=dict)
    recent_mistakes: list[str] = Field(default_factory=list)


class CitationOut(BaseModel):
    chunk_id: Optional[str] = None
    source_title: str
    author_org: Optional[str] = None
    page_number: Optional[int] = None
    source_url: Optional[str] = None
    snippet: Optional[str] = None


class AskDoubtResponse(BaseModel):
    explanation_text: str
    had_sufficient_context: bool
    model_used: str
    citations: list[CitationOut]


# ---------------------------------------------------------------------------
# /ai/embed
# ---------------------------------------------------------------------------

class EmbedRequest(BaseModel):
    texts: list[str]


class EmbedResponse(BaseModel):
    embeddings: list[list[float]]


# ---------------------------------------------------------------------------
# /ai/generate-practice
# ---------------------------------------------------------------------------

class GeneratePracticeRequest(BaseModel):
    topic_name: str
    difficulty: str = "INTERMEDIATE"
    count: int = 5
    language: str = "ENGLISH"
    concept_focus: Optional[str] = None


class GeneratedQuestion(BaseModel):
    text: str
    type: str = "MULTIPLE_CHOICE"
    options: Optional[list[str]] = None
    correct_answer: str
    explanation: str
    concept_tested: str
    difficulty: str = "INTERMEDIATE"


class GeneratePracticeResponse(BaseModel):
    questions: list[GeneratedQuestion]


# ---------------------------------------------------------------------------
# /ai/analyze-answer
# ---------------------------------------------------------------------------

class AnalyzeAnswerRequest(BaseModel):
    question_text: str
    correct_answer: str
    student_answer: str
    explanation: str


class AnalyzeAnswerResponse(BaseModel):
    is_correct: bool
    misconception_hint: Optional[str] = None


# ---------------------------------------------------------------------------
# /ai/analyze-risk (optional AI-assisted narrative on top of deterministic score)
# ---------------------------------------------------------------------------

class AnalyzeRiskRequest(BaseModel):
    student_name: str
    average_score: Optional[float] = None
    weakest_topic: Optional[str] = None
    reasons: list[str] = Field(default_factory=list)


class AnalyzeRiskResponse(BaseModel):
    summary: str
    recommended_intervention: str


# ---------------------------------------------------------------------------
# /ai/ingest-document
# ---------------------------------------------------------------------------

class IngestDocumentRequest(BaseModel):
    document_id: str
    file_path: str
    subject_name: Optional[str] = None
    default_topic_id: Optional[str] = None


class IngestDocumentResponse(BaseModel):
    chunk_count: int
    page_count: int
