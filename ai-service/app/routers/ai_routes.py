"""All internal AI endpoints, called only by the Node.js backend."""
import logging

from fastapi import APIRouter, HTTPException

from app.schemas.ai_schemas import (
    AskDoubtRequest, AskDoubtResponse, CitationOut,
    EmbedRequest, EmbedResponse,
    GeneratePracticeRequest, GeneratePracticeResponse, GeneratedQuestion,
    AnalyzeAnswerRequest, AnalyzeAnswerResponse,
    AnalyzeRiskRequest, AnalyzeRiskResponse,
    IngestDocumentRequest, IngestDocumentResponse,
)
from app.services.rag_service import answer_doubt
from app.services.embedding_service import embed_texts
from app.services.practice_generation_service import generate_practice_questions
from app.services.answer_analysis_service import analyze_answer
from app.services.ingestion_service import ingest_pdf
from app.services.gemini_service import generate_text, GeminiUnavailableError, GeminiTimeoutError

logger = logging.getLogger("edubridge.routes")
router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/ask", response_model=AskDoubtResponse)
def ask(request: AskDoubtRequest):
    result = answer_doubt(
        question_text=request.question_text,
        topic_id=request.topic_id,
        topic_name=request.topic_name,
        language=request.language,
        difficulty=request.difficulty,
        student_level=request.student_level,
        student_mastery=request.student_mastery,
        recent_mistakes=request.recent_mistakes,
    )
    return AskDoubtResponse(
        explanation_text=result["explanation_text"],
        had_sufficient_context=result["had_sufficient_context"],
        model_used=result["model_used"],
        citations=[CitationOut(**c) for c in result["citations"]],
    )


@router.post("/embed", response_model=EmbedResponse)
def embed(request: EmbedRequest):
    try:
        vectors = embed_texts(request.texts)
    except Exception as exc:  # noqa: BLE001
        logger.error("Embedding failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Embedding failed: {exc}") from exc
    return EmbedResponse(embeddings=vectors)


@router.post("/generate-practice", response_model=GeneratePracticeResponse)
def generate_practice(request: GeneratePracticeRequest):
    questions = generate_practice_questions(
        topic_name=request.topic_name,
        difficulty=request.difficulty,
        count=request.count,
        language=request.language,
        concept_focus=request.concept_focus,
    )
    return GeneratePracticeResponse(questions=[GeneratedQuestion(**q) for q in questions])


@router.post("/analyze-answer", response_model=AnalyzeAnswerResponse)
def analyze_answer_route(request: AnalyzeAnswerRequest):
    result = analyze_answer(
        question_text=request.question_text,
        correct_answer=request.correct_answer,
        student_answer=request.student_answer,
        explanation=request.explanation,
    )
    return AnalyzeAnswerResponse(**result)


@router.post("/analyze-risk", response_model=AnalyzeRiskResponse)
def analyze_risk(request: AnalyzeRiskRequest):
    """
    Optional AI-assisted narrative layer on top of the Node backend's
    deterministic risk score. The score and reasons themselves are always
    computed deterministically in Node (see backend/src/services/riskEngine.service.ts);
    this endpoint only turns those reasons into a brief natural-language
    summary and intervention suggestion for the teacher.
    """
    reasons_block = "\n".join(f"- {r}" for r in request.reasons) or "No specific reasons provided."
    prompt = f"""A teacher is reviewing a student flagged by an academic risk system.

Student: {request.student_name}
Average score: {request.average_score if request.average_score is not None else "N/A"}
Weakest topic: {request.weakest_topic or "N/A"}
Reasons the system flagged this student:
{reasons_block}

Write:
1. A 1-2 sentence plain-language summary of the situation for a busy teacher.
2. One concrete, actionable intervention suggestion (1 sentence).

Respond as JSON: {{"summary": "...", "recommended_intervention": "..."}}"""

    try:
        from app.services.gemini_service import generate_structured_json
        result = generate_structured_json(prompt, temperature=0.3, max_output_tokens=300)
        return AnalyzeRiskResponse(
            summary=result.get("summary", "Summary unavailable."),
            recommended_intervention=result.get("recommended_intervention", "Review with student directly."),
        )
    except (GeminiUnavailableError, GeminiTimeoutError) as exc:
        logger.warning("Risk narrative generation unavailable, falling back to reasons list: %s", exc)
        return AnalyzeRiskResponse(
            summary=f"{request.student_name} was flagged based on {len(request.reasons)} signal(s). See reasons for detail.",
            recommended_intervention="Schedule a short check-in to review recent practice attempts together.",
        )


@router.post("/ingest-document", response_model=IngestDocumentResponse)
def ingest_document(request: IngestDocumentRequest):
    try:
        result = ingest_pdf(
            document_id=request.document_id,
            file_path=request.file_path,
            default_topic_id=request.default_topic_id,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=f"File not found at {request.file_path}") from exc
    except Exception as exc:  # noqa: BLE001
        logger.error("Ingestion failed for %s: %s", request.document_id, exc)
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}") from exc
    return IngestDocumentResponse(**result)
