"""
Policy Compliance Agent — checks action items against company policies.
"""
from __future__ import annotations
import asyncio
import json
from typing import Any, List
from langchain_core.messages import HumanMessage

from backend.agents._base import get_llm, extract_json
from prompts.prompts import COMPLIANCE_PROMPT


async def run(verified_items: List[Any], policy_chunks: List[str]) -> dict:
    """
    Returns: {
        compliance_results, total_flags, critical_flags
    }
    """
    llm = get_llm(temperature=0.0)
    items_str = json.dumps(verified_items, indent=2)
    chunks_str = "\n---\n".join(policy_chunks) if policy_chunks else "No policies loaded."

    prompt = COMPLIANCE_PROMPT.format(
        verified_items=items_str,
        policy_chunks=chunks_str,
    )
    messages = [HumanMessage(content=prompt)]

    loop = asyncio.get_event_loop()
    response = await loop.run_in_executor(None, llm.invoke, messages)
    result = extract_json(response.content)

    compliance_results = result.get("compliance_results", [])
    # Ensure all compliance fields exist
    for item in compliance_results:
        item.setdefault("compliant", True)
        item.setdefault("flag", None)
        item.setdefault("policy_reference", None)
        item.setdefault("severity", "none")
        item.setdefault("context", None)
        item.setdefault("context_source", None)

    total_flags = result.get("total_flags", sum(1 for i in compliance_results if not i.get("compliant", True)))
    critical_flags = result.get("critical_flags", sum(1 for i in compliance_results if i.get("severity") == "critical"))

    return {
        "compliance_results": compliance_results,
        "total_flags": total_flags,
        "critical_flags": critical_flags,
    }
