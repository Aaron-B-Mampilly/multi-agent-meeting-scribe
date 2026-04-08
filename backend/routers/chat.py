"""
Chat Router — Handles chat requests for specific meetings.
"""
from __future__ import annotations
from fastapi import APIRouter, HTTPException

from backend.models.schemas import ChatRequest, ChatResponse
from backend.rag.vectorstore import query_transcript
from backend.agents import chat_agent

router = APIRouter(prefix="/chat", tags=["chat"])

@router.post("/ask", response_model=ChatResponse)
async def ask_question(request: ChatRequest):
    # Retrieve relevant context from the specified transcript
    context_chunks = await query_transcript(
        file_id=request.file_id,
        query_text=request.message,
        n_results=10
    )
    
    try:
        result = await chat_agent.run(
            question=request.message,
            context_chunks=context_chunks,
            history=request.history,
        )
        return ChatResponse(
            answer=result.get("answer", "I couldn't generate an answer."),
            sources=result.get("sources", [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
