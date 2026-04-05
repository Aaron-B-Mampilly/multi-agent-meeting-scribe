"""
Extraction Agent — extracts action items, decisions, and commitments from transcript.
"""
from __future__ import annotations
import asyncio
import uuid
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import EXTRACTION_PROMPT


async def run(transcript: str) -> dict:
    """
    Returns: { action_items: List[dict] }
    """
    llm = get_llm(temperature=0.0)
    prompt = EXTRACTION_PROMPT.format(transcript=transcript)
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    items = result.get("action_items", [])
    # Ensure each item has required fields and a stable item_id
    enriched = []
    for i, item in enumerate(items):
        item.setdefault("item_id", str(uuid.uuid4()))
        item.setdefault("source_line", i + 1)
        item.setdefault("confidence", 0.7)
        item.setdefault("category", "task")
        item.setdefault("owner", None)
        item.setdefault("deadline", None)
        item.setdefault("source_sentence", "")
        enriched.append(item)

    return {"action_items": enriched}
