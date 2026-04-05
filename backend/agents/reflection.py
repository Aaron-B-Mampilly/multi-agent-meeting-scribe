"""
Reflection Agent — reviews enriched action items for hallucinations and errors.
"""
from __future__ import annotations
import asyncio
import json
from typing import Any, List
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import REFLECTION_PROMPT


async def run(enriched_items: List[Any], transcript: str) -> dict:
    """
    Returns: {
        verified_items, corrections, reflection_passed, reflection_notes
    }
    """
    llm = get_llm(temperature=0.0)
    items_str = json.dumps(enriched_items, indent=2)

    prompt = REFLECTION_PROMPT.format(
        enriched_items=items_str,
        transcript=transcript,
    )
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    return {
        "verified_items": result.get("verified_items", enriched_items),
        "corrections": result.get("corrections", []),
        "reflection_passed": result.get("reflection_passed", True),
        "reflection_notes": result.get("reflection_notes", "No corrections needed."),
    }
