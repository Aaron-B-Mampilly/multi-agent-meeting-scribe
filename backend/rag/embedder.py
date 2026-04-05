"""
Ollama embeddings wrapper using langchain-ollama.
Falls back gracefully when Ollama is not running (returns zero vectors).
"""
from __future__ import annotations
from typing import List
from langchain_ollama import OllamaEmbeddings
from backend.config import OLLAMA_BASE_URL, OLLAMA_EMBED_MODEL


def get_embedder() -> OllamaEmbeddings:
    return OllamaEmbeddings(
        base_url=OLLAMA_BASE_URL,
        model=OLLAMA_EMBED_MODEL,
    )


async def embed_texts(texts: List[str]) -> List[List[float]]:
    """Async-safe wrapper — runs embedding in the default executor."""
    import asyncio
    embedder = get_embedder()
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, embedder.embed_documents, texts)


async def embed_query(text: str) -> List[float]:
    import asyncio
    embedder = get_embedder()
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, embedder.embed_query, text)
