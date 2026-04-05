"""
Pipeline routers — async and sync pipeline execution, status polling.
"""
from __future__ import annotations
import asyncio
import uuid
from datetime import datetime
from typing import List

from fastapi import APIRouter, BackgroundTasks, HTTPException

from backend.models.schemas import (
    PipelineRunRequest,
    PipelineSyncRequest,
    PipelineStatus,
    SessionSummary,
)
from backend.pipelines.meeting_pipeline import (
    PIPELINE_STATUSES,
    PIPELINE_RESULTS,
    run_pipeline,
    get_status,
    get_result,
)
from backend.routers.upload import get_transcript_text

router = APIRouter(prefix="/pipeline", tags=["pipeline"])

# In-memory session list (replace with DB in production)
_SESSIONS: List[dict] = []


@router.post("/run")
async def run_pipeline_async(request: PipelineRunRequest, background_tasks: BackgroundTasks):
    transcript_text = get_transcript_text(request.transcript_id)
    if not transcript_text:
        raise HTTPException(status_code=404, detail=f"Transcript {request.transcript_id} not found. Upload it first.")

    session_id = str(uuid.uuid4())
    _SESSIONS.append({
        "session_id": session_id,
        "session_name": request.session_name,
        "created_at": datetime.utcnow().isoformat(),
        "status": "running",
        "transcript_id": request.transcript_id,
    })

    # Kick off as background task
    background_tasks.add_task(
        _run_in_background,
        transcript_text,
        session_id,
        request.session_name,
    )

    return {"session_id": session_id, "status": "running"}


async def _run_in_background(transcript: str, session_id: str, session_name: str):
    try:
        await run_pipeline(transcript, session_id, session_name)
        _update_session_status(session_id, "completed")
    except Exception as e:
        print(f"[Pipeline] Error in session {session_id}: {e}")
        _update_session_status(session_id, "failed")


def _update_session_status(session_id: str, status: str):
    for s in _SESSIONS:
        if s["session_id"] == session_id:
            s["status"] = status
            result = get_result(session_id)
            if result:
                s["action_item_count"] = len(result.action_items)
                s["flag_count"] = len(result.policy_flags)
            break


@router.get("/status/{session_id}", response_model=PipelineStatus)
async def get_pipeline_status(session_id: str):
    status = get_status(session_id)
    if not status:
        raise HTTPException(status_code=404, detail="Session not found")
    return PipelineStatus(**status)


@router.post("/run/sync")
async def run_pipeline_sync(request: PipelineSyncRequest):
    """Synchronous pipeline for small transcripts / demo use."""
    session_id = str(uuid.uuid4())
    _SESSIONS.append({
        "session_id": session_id,
        "session_name": request.session_name,
        "created_at": datetime.utcnow().isoformat(),
        "status": "running",
    })

    try:
        result = await run_pipeline(request.transcript_text, session_id, request.session_name)
        _update_session_status(session_id, "completed")
        return result
    except Exception as e:
        _update_session_status(session_id, "failed")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sessions", response_model=List[SessionSummary])
async def list_sessions():
    return [
        SessionSummary(
            session_id=s["session_id"],
            session_name=s.get("session_name", ""),
            created_at=s.get("created_at", datetime.utcnow().isoformat()),
            status=s.get("status", "unknown"),
            action_item_count=s.get("action_item_count", 0),
            flag_count=s.get("flag_count", 0),
        )
        for s in _SESSIONS
    ]


@router.delete("/session/{session_id}")
async def delete_session_pipeline(session_id: str):
    global _SESSIONS
    original_len = len(_SESSIONS)
    _SESSIONS = [s for s in _SESSIONS if s["session_id"] != session_id]
    PIPELINE_RESULTS.pop(session_id, None)
    PIPELINE_STATUSES.pop(session_id, None)
    if len(_SESSIONS) == original_len:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": True}
