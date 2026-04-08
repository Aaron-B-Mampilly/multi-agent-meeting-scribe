"""
Meeting Pipeline — orchestrates all 6 agents in sequence.
Progress is tracked in an in-memory status store keyed by session_id.
"""
from __future__ import annotations
import asyncio
import uuid
from datetime import datetime
from typing import Any, Dict, Optional

from backend.agents import (
    coordinator,
    extraction,
    retrieval as retrieval_agent,
    reflection,
    compliance,
    contradiction as contradiction_agent,
    email_agent,
    sentiment,
)
from backend.rag import vectorstore
from backend.models.schemas import AuditEntry, Contradiction, PipelineResult, PolicyFlag

# ---------------------------------------------------------------------------
# In-memory session state store
# ---------------------------------------------------------------------------

PIPELINE_STATUSES: Dict[str, Dict[str, Any]] = {}
PIPELINE_RESULTS: Dict[str, Optional[PipelineResult]] = {}

AGENT_ORDER = ["coordinator", "sentiment", "extraction", "retrieval", "reflection", "compliance", "email"]


def _agent_index(name: str) -> int:
    try:
        return AGENT_ORDER.index(name)
    except ValueError:
        return -1


def update_status(session_id: str, current_agent: str) -> None:
    idx = _agent_index(current_agent)
    completed = AGENT_ORDER[:idx]
    pending = AGENT_ORDER[idx + 1:]
    progress = int((idx / len(AGENT_ORDER)) * 100)
    PIPELINE_STATUSES[session_id] = {
        "session_id": session_id,
        "status": "running",
        "current_agent": current_agent,
        "agents_completed": completed,
        "agents_pending": pending,
        "progress_pct": progress,
    }


def get_status(session_id: str) -> Optional[Dict[str, Any]]:
    return PIPELINE_STATUSES.get(session_id)


def get_result(session_id: str) -> Optional[PipelineResult]:
    return PIPELINE_RESULTS.get(session_id)


# ---------------------------------------------------------------------------
# Main pipeline
# ---------------------------------------------------------------------------

async def run_pipeline(transcript: str, session_id: str, session_name: str) -> PipelineResult:
    audit = []

    try:
        # ── Step 1: Coordinator ──────────────────────────────────────────────
        update_status(session_id, "coordinator")
        coord_output = await coordinator.run(transcript)
        audit.append(AuditEntry(
            agent="coordinator",
            timestamp=datetime.utcnow(),
            action="decomposed",
            detail=coord_output.get("meeting_summary", ""),
        ))

        # ── Step 1.5: Sentiment ──────────────────────────────────────────────
        update_status(session_id, "sentiment")
        sentiment_output = await sentiment.run(transcript)
        speaker_sentiments = sentiment_output.get("speaker_sentiments", [])
        audit.append(AuditEntry(
            agent="sentiment",
            timestamp=datetime.utcnow(),
            action="analyzed",
            detail=f"Analyzed sentiment for {len(speaker_sentiments)} speakers",
        ))

        # ── Step 2: Extraction ───────────────────────────────────────────────
        update_status(session_id, "extraction")
        extracted = await extraction.run(transcript)
        items = extracted.get("action_items", [])
        audit.append(AuditEntry(
            agent="extraction",
            timestamp=datetime.utcnow(),
            action="extracted",
            detail=f"{len(items)} action items found",
        ))

        # ── Step 3: Retrieval (policy + document context) ────────────────────
        update_status(session_id, "retrieval")
        policy_chunks, doc_chunks = await asyncio.gather(
            vectorstore.query(items, "policies"),
            vectorstore.query(items, "reports"),
        )
        all_chunks = policy_chunks + doc_chunks
        enriched_output = await retrieval_agent.run(items, all_chunks)
        enriched = enriched_output.get("enriched_items", items)
        audit.append(AuditEntry(
            agent="retrieval",
            timestamp=datetime.utcnow(),
            action="enriched",
            detail=f"{len(policy_chunks)} policy + {len(doc_chunks)} document chunks retrieved",
        ))

        # ── Step 4: Reflection ───────────────────────────────────────────────
        update_status(session_id, "reflection")
        reflected_output = await reflection.run(enriched, transcript)
        verified = reflected_output.get("verified_items", enriched)
        audit.append(AuditEntry(
            agent="reflection",
            timestamp=datetime.utcnow(),
            action="verified",
            detail=reflected_output.get("reflection_notes", ""),
        ))

        # ── Step 5: Compliance ───────────────────────────────────────────────
        update_status(session_id, "compliance")
        compliance_output = await compliance.run(verified, policy_chunks)
        
        # LLMs may only return flagged items or empty list. Merge safely with verified items.
        returned_flags = compliance_output.get("compliance_results", [])
        if not isinstance(returned_flags, list):
            returned_flags = []
            
        compliance_dict = {f.get("task", ""): f for f in returned_flags if isinstance(f, dict) and f.get("task")}
        
        compliance_results = []
        for v_item in verified:
            task_str = v_item.get("task", "")
            if task_str in compliance_dict:
                merged = {**v_item, **compliance_dict[task_str]}
            else:
                merged = {**v_item, "compliant": True, "flag": None, "policy_reference": None, "severity": "none"}
            compliance_results.append(merged)

        total_flags = compliance_output.get("total_flags", sum(1 for i in compliance_results if not i.get("compliant", True)))
        
        audit.append(AuditEntry(
            agent="compliance",
            timestamp=datetime.utcnow(),
            action="checked",
            detail=f"{total_flags} policy flags raised",
        ))

        # ── Step 6: Contradiction detection ─────────────────────────────────
        past_memory = await vectorstore.query_memory(session_id)
        contradiction_output = await contradiction_agent.run(verified, past_memory)
        raw_contradictions = contradiction_output.get("contradictions", [])
        contradictions = [
            Contradiction(
                current_task=c.get("current_task", ""),
                conflicting_session_id=c.get("conflicting_session_id", ""),
                conflicting_task=c.get("conflicting_task", ""),
                explanation=c.get("explanation", ""),
            )
            for c in raw_contradictions
        ]

        # ── Step 7: Email draft ──────────────────────────────────────────────
        update_status(session_id, "email")
        email_text = await email_agent.run(
            coord_output.get("meeting_summary", ""),
            compliance_results,
            [item for item in compliance_results if not item.get("compliant", True)],
            coord_output.get("speaker_list", []),
        )
        audit.append(AuditEntry(
            agent="email",
            timestamp=datetime.utcnow(),
            action="drafted",
            detail="Follow-up email generated",
        ))

        # ── Step 8: Store to memory ──────────────────────────────────────────
        await vectorstore.store_memory(
            session_id,
            verified,
            coord_output.get("meeting_summary", ""),
        )

        # ── Build result ─────────────────────────────────────────────────────
        policy_flags = [
            PolicyFlag(**{
                **item,
                "flag_id": str(uuid.uuid4()),
                "task": item.get("task", ""),
                "source_sentence": item.get("source_sentence", ""),
                "compliant": item.get("compliant", True),
                "flag": item.get("flag"),
                "policy_reference": item.get("policy_reference"),
                "severity": item.get("severity", "none"),
            })
            for item in compliance_results
            if not item.get("compliant", True)
        ]

        all_items = [
            PolicyFlag(**{
                **item,
                "flag_id": str(uuid.uuid4()),
                "task": item.get("task", ""),
                "source_sentence": item.get("source_sentence", ""),
                "compliant": item.get("compliant", True),
                "flag": item.get("flag"),
                "policy_reference": item.get("policy_reference"),
                "severity": item.get("severity", "none"),
            })
            for item in compliance_results
        ]

        result = PipelineResult(
            session_id=session_id,
            session_name=session_name or coord_output.get("meeting_summary", "")[:50],
            meeting_summary=coord_output.get("meeting_summary", ""),
            action_items=all_items,
            policy_flags=policy_flags,
            contradictions=contradictions,
            email_draft=email_text,
            audit_trail=audit,
            speaker_sentiments=speaker_sentiments,
        )

        PIPELINE_RESULTS[session_id] = result
        PIPELINE_STATUSES[session_id] = {
            **PIPELINE_STATUSES.get(session_id, {}),
            "status": "completed",
            "progress_pct": 100,
            "agents_completed": AGENT_ORDER,
            "agents_pending": [],
        }

        return result

    except Exception as exc:
        PIPELINE_STATUSES[session_id] = {
            **PIPELINE_STATUSES.get(session_id, {}),
            "status": "failed",
            "current_agent": "error",
        }
        raise exc
