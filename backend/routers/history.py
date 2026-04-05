"""
History routers — cross-session search and contradiction archive.
"""
from __future__ import annotations
from fastapi import APIRouter, Query

from backend.pipelines.meeting_pipeline import PIPELINE_RESULTS, PIPELINE_STATUSES

router = APIRouter(prefix="/history", tags=["history"])


@router.get("/sessions")
async def list_history():
    sessions = []
    for session_id, result in PIPELINE_RESULTS.items():
        if result:
            sessions.append({
                "session_id": session_id,
                "session_name": result.session_name,
                "date": result.audit_trail[0].timestamp.isoformat() if result.audit_trail else "",
                "action_item_count": len(result.action_items),
                "flag_count": len(result.policy_flags),
            })
    return sessions


@router.get("/search")
async def search_history(q: str = Query(..., description="Search query")):
    q_lower = q.lower()
    matches = []
    for session_id, result in PIPELINE_RESULTS.items():
        if not result:
            continue
        if q_lower in result.session_name.lower() or q_lower in result.meeting_summary.lower():
            matches.append({
                "session_id": session_id,
                "session_name": result.session_name,
                "meeting_summary": result.meeting_summary,
                "matched_items": [
                    item.dict()
                    for item in result.action_items
                    if q_lower in item.task.lower()
                ],
            })
    return matches


@router.get("/contradictions")
async def list_all_contradictions():
    all_contradictions = []
    for session_id, result in PIPELINE_RESULTS.items():
        if result and result.contradictions:
            for c in result.contradictions:
                all_contradictions.append({
                    "session_id": session_id,
                    **c.dict(),
                })
    return all_contradictions


@router.delete("/session/{session_id}")
async def delete_history_session(session_id: str):
    PIPELINE_RESULTS.pop(session_id, None)
    PIPELINE_STATUSES.pop(session_id, None)
    return {"deleted": True, "session_id": session_id}
