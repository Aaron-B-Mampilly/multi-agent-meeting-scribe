"""
Shared LLM factory for all agents.
"""
from __future__ import annotations
from langchain_ollama import ChatOllama
from backend.config import OLLAMA_BASE_URL, OLLAMA_MODEL
import json
import re


def get_llm(temperature: float = 0.1) -> ChatOllama:
    return ChatOllama(
        base_url=OLLAMA_BASE_URL,
        model=OLLAMA_MODEL,
        temperature=temperature,
    )


def extract_json(text: str) -> dict | list:
    """
    Robustly extract the first valid JSON object or array from an LLM response.
    Handles common cases where the model wraps JSON in markdown code fences.
    """
    # Strip markdown code fences
    text = re.sub(r"```(?:json)?", "", text).strip()
    text = text.rstrip("`").strip()

    # Try direct parse first
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # Try to find the first { or [ and parse from there
    for start_char, end_char in [('{', '}'), ('[', ']')]:
        start = text.find(start_char)
        if start == -1:
            continue
        # Find matching closing brace
        depth = 0
        end = -1
        for i, c in enumerate(text[start:], start):
            if c == start_char:
                depth += 1
            elif c == end_char:
                depth -= 1
                if depth == 0:
                    end = i
                    break
        if end != -1:
            try:
                return json.loads(text[start:end + 1])
            except json.JSONDecodeError:
                pass

    # Return empty dict as fallback
    return {}
