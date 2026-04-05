"""
Coordinator Agent — decomposes a meeting transcript into sub-tasks.
"""
from __future__ import annotations
import asyncio
from langchain_core.messages import HumanMessage, SystemMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import COORDINATOR_PROMPT


async def run(transcript: str) -> dict:
    """
    Returns: {
        tasks, meeting_summary, speaker_list, meeting_type
    }
    """
    llm = get_llm(temperature=0.1)
    prompt = COORDINATOR_PROMPT.format(transcript=transcript)
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    return {
        "tasks": result.get("tasks", []),
        "meeting_summary": result.get("meeting_summary", "Meeting summary unavailable"),
        "speaker_list": result.get("speaker_list", []),
        "meeting_type": result.get("meeting_type", "other"),
    }
