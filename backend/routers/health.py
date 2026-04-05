"""
GET /health — system status check for Ollama and ChromaDB.
"""
from fastapi import APIRouter
import httpx
from backend.config import OLLAMA_BASE_URL, OLLAMA_MODEL
from backend.rag.vectorstore import get_client

router = APIRouter()


@router.get("/health")
async def health_check():
    # Check Ollama
    ollama_status = "disconnected"
    try:
        async with httpx.AsyncClient(timeout=3) as client:
            resp = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if resp.status_code == 200:
                ollama_status = "connected"
    except Exception:
        pass

    # Check ChromaDB
    chroma_status = "disconnected"
    try:
        client = get_client()
        client.list_collections()
        chroma_status = "connected"
    except Exception:
        pass

    return {
        "status": "ok",
        "ollama": ollama_status,
        "chromadb": chroma_status,
        "model": OLLAMA_MODEL,
    }
