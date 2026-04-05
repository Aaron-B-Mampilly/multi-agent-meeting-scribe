"""
Contradiction Detection Agent — finds conflicts between current and past meetings.
"""
from __future__ import annotations
import asyncio
import json
from typing import Any, List
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import CONTRADICTION_PROMPT


async def run(current_items: List[Any], past_memory: List[str]) -> dict:
    """
    Returns: { contradictions: List[dict], contradiction_count: int }
    """
    llm = get_llm(temperature=0.0)
    items_str = json.dumps(current_items, indent=2)
    memory_str = "\n---\n".join(past_memory) if past_memory else "No previous meeting history."

    prompt = CONTRADICTION_PROMPT.format(
        current_items=items_str,
        past_memory=memory_str,
    )
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    contradictions = result.get("contradictions", [])
    return {
        "contradictions": contradictions,
        "contradiction_count": len(contradictions),
    }
