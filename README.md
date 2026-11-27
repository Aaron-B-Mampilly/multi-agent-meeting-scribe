# 🤖 Multi-Agent Meeting Scribe

> A fully local, multi-agent AI system that scribes, reasons, and acts on meeting transcripts — extracting action items, cross-referencing company policies, detecting contradictions, and generating follow-up emails automatically.

**Zero cloud cost. Zero API keys. Runs entirely on Llama 3.1 8B via Ollama.**

---

## ✨ Features

| Feature | Description |
|---|---|
| 🧠 **9-Agent Pipeline** | Coordinator → Extraction → Retrieval → Reflection → Compliance → Email |
| 📋 **Action Item Extraction** | Every commitment, decision, and task with owner, deadline, and confidence score |
| 🔍 **RAG Context Enrichment** | Cross-references uploaded policy docs and reports via ChromaDB |
| 🪞 **Reflection Agent** | Catches hallucinations and wrong owner assignments before output |
| 🛡️ **Policy Compliance** | Flags GDPR violations, approval requirements, and policy conflicts |
| ⚡ **Cross-Session Memory** | ChromaDB stores past meeting summaries — contradictions are auto-detected |
| 📧 **Email Draft** | Professional follow-up email generated automatically |
| 📊 **BERTScore Evaluation** | Measurable quality metric for extract accuracy |
| 🎨 **Glassmorphism UI** | Dark mode React interface with live agent status animation |

---

## 🏗️ Architecture

```
Frontend (React 18 + Vite)        ← Dark glassmorphism UI
        ↓ HTTP (Axios)
Backend (FastAPI + Uvicorn)       ← REST API
        ↓
6-Agent Pipeline (LangChain)
  1. Coordinator    — decomposes transcript into tasks
  2. Extraction     — extracts action items with confidence scores
  3. Retrieval      — enriches items with RAG context from ChromaDB
  4. Reflection     — catches hallucinations and errors
  5. Compliance     — policy violation detection with severity
  6. Email Agent    — generates professional follow-up email
        ↓
ChromaDB (4 collections)          ← Local vector database
  • meeting_transcripts
  • company_policies
  • corporate_reports
  • meeting_memory
        ↓
Ollama                            ← Local LLM runtime
  • llama3.1:8b   (inference)
  • all-minilm    (embeddings)
```

---

## 🚀 Quick Start

### Prerequisites

1. [Install Ollama](https://ollama.com) and pull required models:
```bash
ollama pull llama3.1:8b
ollama pull all-minilm
```

2. Python 3.11+ and Node.js 18+

### Terminal 1 — Ollama

```bash
ollama serve
```

### Terminal 2 — Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

> API docs available at http://localhost:8000/docs

### Terminal 3 — Frontend

```bash
cd frontend
npm install
npm run dev
```

> Open http://localhost:5173

---

## 📁 Project Structure

```
multi-agent-meeting-scribe/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── config.py            # All configuration
│   ├── agents/              # 6 agent modules
│   ├── pipelines/           # Pipeline orchestration
│   ├── rag/                 # ChromaDB + SAC chunking + embeddings
│   ├── routers/             # FastAPI route handlers
│   ├── models/              # Pydantic schemas
│   └── utils/               # File parsers + BERTScore
├── frontend/
│   └── src/
│       ├── pages/           # Dashboard, History, Documents
│       ├── components/      # 8 UI components
│       ├── api/             # Axios client
│       └── styles/          # Glassmorphism CSS
├── prompts/
│   └── prompts.py           # All 7 agent prompt templates
├── tests/                   # pytest unit + integration tests
└── sample_data/             # Demo transcript + policy
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | System status (Ollama + ChromaDB) |
| `POST` | `/upload/transcript` | Upload meeting transcript |
| `POST` | `/upload/policy` | Upload policy document |
| `POST` | `/pipeline/run` | Start async pipeline |
| `POST` | `/pipeline/run/sync` | Synchronous pipeline (demo) |
| `GET` | `/pipeline/status/{id}` | Poll pipeline progress |
| `GET` | `/results/{id}` | Full session results |
| `GET` | `/results/{id}/action-items` | Action items only |
| `GET` | `/results/{id}/email` | Email draft |
| `GET` | `/history/search?q=` | ChromaDB memory search |
| `POST` | `/eval/bertscore` | BERTScore evaluation |

Full interactive docs: http://localhost:8000/docs

---

## 🧪 Running Tests

```bash
cd backend
pip install pytest pytest-asyncio
pytest ../tests/ -v
```

---

## ⚙️ Configuration

Edit `.env` in the project root:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.1:8b
OLLAMA_EMBED_MODEL=all-minilm
CHROMA_PATH=./chroma_db
BACKEND_PORT=8000
FRONTEND_PORT=5173
```

---

## 🎯 Demo Walkthrough

1. Upload `sample_data/sample_transcript.txt` via the Upload panel
2. Upload `sample_data/sample_policy.txt` as a Compliance policy
3. Click **Run AI Pipeline** and watch the 6-agent status animate
4. Review extracted action items with confidence bars
5. Check Policy Flags for GDPR violations (the sample transcript has one: 45-day deletion vs 30-day max)
6. Copy the generated follow-up email
7. Check Audit Trail for the full MEP log

---

## 🧠 Key Design Decisions

- **SAC Chunking** — Summary-Augmented Chunking prepends document summaries to every chunk for richer retrieval
- **Reflection Loop** — A dedicated agent re-reads the transcript to catch extraction errors before output reaches the user
- **Async Pipeline** — POST `/pipeline/run` returns immediately; frontend polls `/pipeline/status` every 1.5s
- **In-Memory State** — Pipeline results and statuses are stored in-memory (production would use a database)
- **No API Keys** — All LLM inference and embeddings run locally via Ollama
