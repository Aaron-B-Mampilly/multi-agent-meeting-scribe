"""
FastAPI application entry point.
"""
from __future__ import annotations
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routers import health, upload, pipeline, results, history, eval as eval_router, chat
from backend.config import BACKEND_PORT


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm up ChromaDB collections on startup
    from backend.rag.vectorstore import get_collection, CHROMA_COLLECTIONS
    for name in CHROMA_COLLECTIONS:
        try:
            get_collection(name)
        except Exception as e:
            print(f"[Startup] Could not init collection '{name}': {e}")
    print("[Startup] ChromaDB collections ready.")
    yield
    print("[Shutdown] Goodbye.")


app = FastAPI(
    title="Multi-Agent Meeting Scribe",
    description="Locally hosted AI system for meeting transcript analysis using Ollama + ChromaDB",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:5174", "http://127.0.0.1:5174",
        "http://localhost:5175", "http://127.0.0.1:5175"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all routers
app.include_router(health.router)
app.include_router(upload.router)
app.include_router(pipeline.router)
app.include_router(results.router)
app.include_router(history.router)
app.include_router(eval_router.router)
app.include_router(chat.router)


@app.get("/")
async def root():
    return {
        "name": "Multi-Agent Meeting Scribe API",
        "version": "1.0.0",
        "docs": "/docs",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=BACKEND_PORT, reload=True)
