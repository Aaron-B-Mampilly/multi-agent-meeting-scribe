"""
Upload routers — transcript, policy, and document file uploads.
"""
from __future__ import annotations
import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from backend.models.schemas import DocumentMeta, UploadResponse
from backend.utils.parser import parse_file
from backend.rag.vectorstore import store_transcript, store_policy, store_document

router = APIRouter(prefix="/upload", tags=["upload"])

# In-memory document registry (replace with DB in production)
_DOC_REGISTRY: List[dict] = []
_TRANSCRIPT_REGISTRY: List[dict] = {}  # file_id → text


@router.post("/transcript", response_model=UploadResponse)
async def upload_transcript(file: UploadFile = File(...)):
    content = await file.read()
    text = parse_file(file.filename or "file.txt", content)
    file_id = str(uuid.uuid4())
    word_count = len(text.split())

    # Store in vectorstore
    chunks = store_transcript(file_id, text, file.filename or "transcript")

    # Cache full text for pipeline use
    _TRANSCRIPT_REGISTRY[file_id] = text

    _DOC_REGISTRY.append({
        "file_id": file_id,
        "filename": file.filename,
        "doc_type": "transcript",
        "uploaded_at": datetime.utcnow().isoformat(),
        "chunk_count": chunks,
    })

    return UploadResponse(
        file_id=file_id,
        filename=file.filename or "",
        status="indexed",
        chunks_created=chunks,
        word_count=word_count,
    )


@router.post("/policy", response_model=UploadResponse)
async def upload_policy(
    file: UploadFile = File(...),
    category: str = Form(default="compliance"),
):
    content = await file.read()
    text = parse_file(file.filename or "policy.pdf", content)
    file_id = str(uuid.uuid4())

    chunks = store_policy(file_id, text, file.filename or "policy", category)

    _DOC_REGISTRY.append({
        "file_id": file_id,
        "filename": file.filename,
        "doc_type": f"policy:{category}",
        "uploaded_at": datetime.utcnow().isoformat(),
        "chunk_count": chunks,
    })

    return UploadResponse(
        file_id=file_id,
        filename=file.filename or "",
        status="indexed",
        chunks_created=chunks,
        collection="company_policies",
    )


@router.post("/document", response_model=UploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    doc_type: str = Form(default="report"),
):
    content = await file.read()
    text = parse_file(file.filename or "document.pdf", content)
    file_id = str(uuid.uuid4())

    chunks = store_document(file_id, text, file.filename or "document", doc_type)

    _DOC_REGISTRY.append({
        "file_id": file_id,
        "filename": file.filename,
        "doc_type": doc_type,
        "uploaded_at": datetime.utcnow().isoformat(),
        "chunk_count": chunks,
    })

    return UploadResponse(
        file_id=file_id,
        filename=file.filename or "",
        status="indexed",
        chunks_created=chunks,
    )


@router.get("/documents")
async def list_documents():
    return _DOC_REGISTRY


@router.delete("/document/{file_id}")
async def delete_document(file_id: str):
    global _DOC_REGISTRY
    original_len = len(_DOC_REGISTRY)
    _DOC_REGISTRY = [d for d in _DOC_REGISTRY if d["file_id"] != file_id]
    _TRANSCRIPT_REGISTRY.pop(file_id, None)
    if len(_DOC_REGISTRY) == original_len:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"deleted": True, "file_id": file_id}


def get_transcript_text(file_id: str) -> Optional[str]:
    """Used by pipeline router to fetch cached transcript text."""
    return _TRANSCRIPT_REGISTRY.get(file_id)
