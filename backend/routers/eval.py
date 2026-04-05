"""
Evaluation router — BERTScore and per-session metrics.
"""
from fastapi import APIRouter, HTTPException

from backend.models.schemas import BertScoreRequest, BertScoreResponse
from backend.utils.metrics import compute_bertscore
from backend.pipelines.meeting_pipeline import get_result

router = APIRouter(prefix="/eval", tags=["evaluation"])


@router.post("/bertscore", response_model=BertScoreResponse)
async def run_bertscore(request: BertScoreRequest):
    result = get_result(request.session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    p, r, f = compute_bertscore(result.meeting_summary, request.reference_summary)
    return BertScoreResponse(precision=p, recall=r, f1=f)


@router.get("/metrics/{session_id}")
async def get_metrics(session_id: str):
    result = get_result(session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")

    items = result.action_items
    confidences = [i.confidence for i in items]
    distribution = {
        "0-0.5": sum(1 for c in confidences if c < 0.5),
        "0.5-0.7": sum(1 for c in confidences if 0.5 <= c < 0.7),
        "0.7-0.9": sum(1 for c in confidences if 0.7 <= c < 0.9),
        "0.9-1.0": sum(1 for c in confidences if c >= 0.9),
    }

    return {
        "confidence_distribution": distribution,
        "avg_confidence": round(sum(confidences) / len(confidences), 2) if confidences else 0.0,
        "reflection_corrections": 0,
        "policy_flags": len(result.policy_flags),
    }
