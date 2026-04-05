"""
BERTScore evaluation helper.
Computes precision, recall, and F1 between candidate and reference strings.
"""
from __future__ import annotations
from typing import Tuple


def compute_bertscore(
    candidate: str,
    reference: str,
    lang: str = "en",
) -> Tuple[float, float, float]:
    """
    Returns (precision, recall, f1) using bert-score library.
    Falls back to (0.0, 0.0, 0.0) if bert-score is not installed.
    """
    try:
        from bert_score import score as bert_score_fn
        P, R, F1 = bert_score_fn(
            [candidate],
            [reference],
            lang=lang,
            verbose=False,
        )
        return float(P[0]), float(R[0]), float(F1[0])
    except ImportError:
        return 0.0, 0.0, 0.0
    except Exception as e:
        print(f"[BERTScore] Error: {e}")
        return 0.0, 0.0, 0.0
