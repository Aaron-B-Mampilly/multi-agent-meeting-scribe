"""
Results routers — fetch pipeline outputs by session_id.
"""
from __future__ import annotations
from typing import List

from fastapi import APIRouter, HTTPException

from backend.models.schemas import ActionItemUpdate, PolicyFlag
from backend.pipelines.meeting_pipeline import get_result

router = APIRouter(prefix="/results", tags=["results"])


def _get_or_404(session_id: str):
    result = get_result(session_id)
    if not result:
        raise HTTPException(status_code=404, detail=f"No results for session {session_id}")
    return result


@router.get("/{session_id}")
async def get_full_results(session_id: str):
    result = _get_or_404(session_id)
    r = result.dict()
    r["metrics"] = {
        "total_items": len(result.action_items),
        "flagged_items": len(result.policy_flags),
        "avg_confidence": (
            round(
                sum(i.confidence for i in result.action_items) / len(result.action_items), 2
            )
            if result.action_items
            else 0.0
        ),
        "reflection_corrections": 0,  # populated by reflection agent if tracked
    }
    return r


@router.get("/{session_id}/action-items")
async def get_action_items(session_id: str):
    return _get_or_404(session_id).action_items


@router.get("/{session_id}/policy-flags")
async def get_policy_flags(session_id: str):
    return _get_or_404(session_id).policy_flags


@router.get("/{session_id}/contradictions")
async def get_contradictions(session_id: str):
    return _get_or_404(session_id).contradictions


@router.get("/{session_id}/email")
async def get_email(session_id: str):
    draft = _get_or_404(session_id).email_draft
    lines = draft.strip().split("\n", 2)
    subject = ""
    body = draft
    if lines and lines[0].lower().startswith("subject:"):
        subject = lines[0][len("subject:"):].strip()
        body = "\n".join(lines[1:]).strip()
    return {"subject": subject, "body": body}


@router.get("/{session_id}/audit")
async def get_audit(session_id: str):
    return _get_or_404(session_id).audit_trail


@router.patch("/{session_id}/action-items/{item_id}")
async def update_action_item(session_id: str, item_id: str, body: ActionItemUpdate):
    result = _get_or_404(session_id)
    for item in result.action_items:
        if item.flag_id == item_id:
            if body.task is not None:
                item.task = body.task
            if body.owner is not None:
                item.owner = body.owner
            if body.deadline is not None:
                item.deadline = body.deadline
            return item
    raise HTTPException(status_code=404, detail="Action item not found")
