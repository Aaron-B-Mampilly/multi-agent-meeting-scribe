"""
Retrieval Agent — enriches action items with context from retrieved document chunks.
"""
from __future__ import annotations
import asyncio
import json
from typing import Any, List
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import RETRIEVAL_PROMPT


async def run(action_items: List[Any], context_chunks: List[str]) -> dict:
    """
    Returns: { enriched_items: List[dict] }
    """
    llm = get_llm(temperature=0.0)
    items_str = json.dumps(action_items, indent=2)
    chunks_str = "\n---\n".join(context_chunks) if context_chunks else "No context available."

    prompt = RETRIEVAL_PROMPT.format(
        action_items=items_str,
        context_chunks=chunks_str,
    )
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    enriched = result.get("enriched_items", action_items)
    # Ensure context fields exist
    for item in enriched:
        item.setdefault("context", None)
        item.setdefault("context_source", None)

    return {"enriched_items": enriched}
