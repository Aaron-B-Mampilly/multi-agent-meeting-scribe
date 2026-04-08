"""
Chat Agent — answers user questions based on meeting transcripts.
"""
from __future__ import annotations
import asyncio
from typing import List, Dict
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import CHAT_PROMPT
from backend.models.schemas import ChatMessage


async def run(question: str, context_chunks: List[str], history: List[ChatMessage]) -> dict:
    """
    Returns: {
        "answer": "...",
        "sources": ["..."]
    }
    """
    llm = get_llm(temperature=0.3)
    chunks_str = "\n---\n".join(context_chunks) if context_chunks else "No relevant context found."
    
    # Format history as string
    history_str = ""
    for msg in history:
        history_str += f"{msg.role.capitalize()}: {msg.content}\n"
    if not history_str:
        history_str = "No prior history."

    prompt = CHAT_PROMPT.format(
        history=history_str,
        question=question,
        context_chunks=chunks_str,
    )
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    return {
        "answer": result.get("answer", "I couldn't generate an answer based on the transcript."),
        "sources": result.get("sources", []),
    }
