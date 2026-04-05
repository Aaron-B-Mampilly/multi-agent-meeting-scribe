"""
SAC — Summary-Augmented Chunking
Each chunk is prepended with a brief summary of the overall document
so that retrieval has richer context even from mid-document chunks.
"""
from __future__ import annotations
from typing import List
from backend.config import MAX_CHUNK_SIZE, CHUNK_OVERLAP


def _split_into_sentences(text: str) -> List[str]:
    """Naive sentence splitter — splits on '. ', '! ', '? '."""
    import re
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    return [s for s in sentences if s]


def _chunk_sentences(sentences: List[str], max_chars: int, overlap: int) -> List[str]:
    chunks: List[str] = []
    current = ""
    for sent in sentences:
        if len(current) + len(sent) + 1 > max_chars and current:
            chunks.append(current.strip())
            # Keep some overlapping context
            words = current.split()
            overlap_words = words[-overlap:] if len(words) > overlap else words
            current = " ".join(overlap_words) + " "
        current += sent + " "
    if current.strip():
        chunks.append(current.strip())
    return chunks


def chunk_text(text: str, doc_summary: str = "") -> List[str]:
    """
    Split `text` into chunks of ≤ MAX_CHUNK_SIZE characters with CHUNK_OVERLAP
    word overlap.  Each chunk is prepended with `doc_summary` when provided
    (Summary-Augmented Chunking).
    """
    sentences = _split_into_sentences(text)
    raw_chunks = _chunk_sentences(sentences, MAX_CHUNK_SIZE, CHUNK_OVERLAP)

    if not doc_summary:
        return raw_chunks

    # Prepend summary to every chunk (SAC)
    prefix = f"[Document summary: {doc_summary[:200]}]\n\n"
    return [prefix + chunk for chunk in raw_chunks]


def chunk_document(text: str, filename: str = "") -> List[str]:
    """
    Generate a lightweight summary from the first 3 sentences, then SAC-chunk.
    """
    sentences = _split_into_sentences(text)
    summary_sentences = sentences[:3]
    doc_summary = " ".join(summary_sentences)
    return chunk_text(text, doc_summary)
