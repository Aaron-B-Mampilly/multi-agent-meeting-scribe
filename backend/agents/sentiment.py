"""
Sentiment Agent — analyzes speaker sentiment, tension, and excitement.
"""
from __future__ import annotations
import asyncio
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import SENTIMENT_PROMPT


async def run(transcript: str) -> dict:
    """
    Returns: {
        "speaker_sentiments": [
            {
                "speaker": str,
                "excitement": int,
                "tension": int,
                "summary": str
            }
        ]
    }
    """
    llm = get_llm(temperature=0.2)
    prompt = SENTIMENT_PROMPT.format(transcript=transcript)
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    return {
        "speaker_sentiments": result.get("speaker_sentiments", [])
    }
