import os
from dotenv import load_dotenv

load_dotenv()

OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "llama3.1:8b")
OLLAMA_EMBED_MODEL: str = os.getenv("OLLAMA_EMBED_MODEL", "all-minilm")
CHROMA_PATH: str = os.getenv("CHROMA_PATH", "./chroma_db")

CHROMA_COLLECTIONS: dict = {
    "transcripts": "meeting_transcripts",
    "policies": "company_policies",
    "reports": "corporate_reports",
    "memory": "meeting_memory",
}

MAX_CHUNK_SIZE: int = 500
CHUNK_OVERLAP: int = 50
CONFIDENCE_THRESHOLD: float = 0.6

BACKEND_PORT: int = int(os.getenv("BACKEND_PORT", "8000"))
