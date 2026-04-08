"""
ChromaDB vector store manager.
Manages four persistent collections:
  - meeting_transcripts
  - company_policies
  - corporate_reports
  - meeting_memory
"""
from __future__ import annotations
import asyncio
import json
import uuid
from typing import Any, Dict, List, Optional

import chromadb
from chromadb.config import Settings

from backend.config import CHROMA_PATH, CHROMA_COLLECTIONS
from backend.rag.embedder import get_embedder


_client: Optional[chromadb.PersistentClient] = None


def get_client() -> chromadb.PersistentClient:
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(
            path=CHROMA_PATH,
            settings=Settings(anonymized_telemetry=False),
        )
    return _client


def get_collection(name: str):
    """Get or create a ChromaDB collection by logical name."""
    client = get_client()
    collection_name = CHROMA_COLLECTIONS.get(name, name)
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"},
    )


# ---------------------------------------------------------------------------
# Upsert helpers
# ---------------------------------------------------------------------------

def upsert_chunks(
    chunks: List[str],
    collection_name: str,
    metadata_base: Optional[Dict[str, Any]] = None,
) -> int:
    """Embed and upsert text chunks into a collection. Returns chunk count."""
    if not chunks:
        return 0
    embedder = get_embedder()
    embeddings = embedder.embed_documents(chunks)
    collection = get_collection(collection_name)
    ids = [str(uuid.uuid4()) for _ in chunks]
    metadatas = [
        {**(metadata_base or {}), "chunk_index": i}
        for i in range(len(chunks))
    ]
    collection.upsert(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas,
    )
    return len(chunks)


# ---------------------------------------------------------------------------
# Query helpers
# ---------------------------------------------------------------------------

def _query_collection(collection_name: str, query_texts: List[str], n_results: int = 5) -> List[str]:
    embedder = get_embedder()
    query_embeddings = embedder.embed_documents(query_texts)
    collection = get_collection(collection_name)
    try:
        results = collection.query(
            query_embeddings=query_embeddings,
            n_results=n_results,
            include=["documents"],
        )
        docs: List[str] = []
        for doc_list in results.get("documents", []):
            docs.extend(doc_list or [])
        return docs
    except Exception:
        return []


async def query_transcript(file_id: str, query_text: str, n_results: int = 5) -> List[str]:
    """Query explicitly within a single transcript by file_id."""
    loop = asyncio.get_event_loop()
    embedder = get_embedder()
    query_embeddings = await loop.run_in_executor(None, embedder.embed_documents, [query_text])
    
    collection = get_collection("transcripts")
    try:
        results = await loop.run_in_executor(
            None,
            lambda: collection.query(
                query_embeddings=query_embeddings,
                where={"file_id": file_id},
                n_results=n_results,
                include=["documents"]
            )
        )
        docs: List[str] = []
        for doc_list in results.get("documents", []):
            docs.extend(doc_list or [])
        return docs
    except Exception:
        return []


async def query(
    action_items: List[Any],
    collection: str,
    n_results: int = 5,
) -> List[str]:
    """Query collection using action item task descriptions as query texts."""
    loop = asyncio.get_event_loop()
    query_texts = []
    for item in action_items:
        if isinstance(item, dict):
            query_texts.append(item.get("task", ""))
        else:
            query_texts.append(str(item))
    if not query_texts:
        return []
    return await loop.run_in_executor(
        None, _query_collection, collection, query_texts, n_results
    )


async def query_memory(session_id: str, n_results: int = 10) -> List[str]:
    """Retrieve past meeting summaries from the memory collection."""
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        None, _query_collection, "memory", [f"session:{session_id}"], n_results
    )


async def store_memory(
    session_id: str,
    verified_items: List[Any],
    meeting_summary: str,
) -> None:
    """Store verified action items + summary into the memory collection."""
    loop = asyncio.get_event_loop()
    chunks = [meeting_summary] + [
        json.dumps(item) if isinstance(item, dict) else str(item)
        for item in verified_items
    ]
    meta = {"session_id": session_id, "type": "meeting_memory"}
    await loop.run_in_executor(None, upsert_chunks, chunks, "memory", meta)


# ---------------------------------------------------------------------------
# Transcript storage
# ---------------------------------------------------------------------------

def store_transcript(file_id: str, text: str, filename: str) -> int:
    from backend.rag.chunker import chunk_document
    chunks = chunk_document(text, filename)
    return upsert_chunks(
        chunks,
        "transcripts",
        {"file_id": file_id, "filename": filename},
    )


def store_policy(file_id: str, text: str, filename: str, category: str) -> int:
    from backend.rag.chunker import chunk_document
    chunks = chunk_document(text, filename)
    return upsert_chunks(
        chunks,
        "policies",
        {"file_id": file_id, "filename": filename, "category": category},
    )


def store_document(file_id: str, text: str, filename: str, doc_type: str) -> int:
    from backend.rag.chunker import chunk_document
    chunks = chunk_document(text, filename)
    return upsert_chunks(
        chunks,
        "reports",
        {"file_id": file_id, "filename": filename, "doc_type": doc_type},
    )


def get_transcript_text(file_id: str) -> Optional[str]:
    """Retrieve all chunks for a transcript and join them."""
    collection = get_collection("transcripts")
    try:
        results = collection.get(
            where={"file_id": file_id},
            include=["documents"],
        )
        docs = results.get("documents", []) or []
        return "\n".join(docs) if docs else None
    except Exception:
        return None
