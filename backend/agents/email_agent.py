"""
Email Draft Agent — generates a professional follow-up email.
"""
from __future__ import annotations
import asyncio
import json
from typing import Any, List
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm
from prompts.prompts import EMAIL_PROMPT


async def run(
    meeting_summary: str,
    verified_items: List[Any],
    compliance_flags: List[Any],
    speaker_list: List[str],
) -> str:
    """
    Returns the raw email text (Subject line + body).
    """
    llm = get_llm(temperature=0.3)
    items_str = json.dumps(verified_items, indent=2)
    flags_str = json.dumps(
        [f for f in compliance_flags if not f.get("compliant", True)],
        indent=2,
    )
    speakers_str = ", ".join(speaker_list) if speaker_list else "Meeting participants"

    prompt = EMAIL_PROMPT.format(
        meeting_summary=meeting_summary,
        verified_items=items_str,
        compliance_flags=flags_str,
        speaker_list=speakers_str,
    )
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    return response.content.strip()
