"""
End-to-end pipeline integration test (mocked LLM).
"""
import asyncio
import pytest
from unittest.mock import MagicMock, patch, AsyncMock


SAMPLE_TRANSCRIPT = """
Sarah: James, please complete the security audit by January 31st.
James: Understood. I'll also send you a summary of the findings by February 3rd.
Sarah: Marcus, coordinate with the client team for demos next week.
Marcus: Will schedule demos for Monday and Tuesday next week.
"""


def make_mock_llm(content: str):
    mock_response = MagicMock()
    mock_response.content = content
    mock_llm = MagicMock()
    mock_llm.invoke.return_value = mock_response
    return mock_llm


@pytest.mark.asyncio
async def test_pipeline_full_run():
    """Full pipeline should return a PipelineResult with all required fields."""
    coord_json = '''{
        "tasks": [],
        "meeting_summary": "Security review planning meeting.",
        "speaker_list": ["Sarah", "James", "Marcus"],
        "meeting_type": "planning"
    }'''

    extract_json = '''{
        "action_items": [
            {
                "task": "Complete the security audit",
                "owner": "James",
                "deadline": "January 31st",
                "source_sentence": "James, please complete the security audit by January 31st.",
                "source_line": 2,
                "confidence": 0.95,
                "category": "task"
            }
        ]
    }'''

    retrieval_json = '''{
        "enriched_items": [
            {
                "task": "Complete the security audit",
                "owner": "James",
                "deadline": "January 31st",
                "source_sentence": "James, please complete the security audit by January 31st.",
                "source_line": 2,
                "confidence": 0.95,
                "category": "task",
                "context": null,
                "context_source": null
            }
        ]
    }'''

    reflection_json = '''{
        "verified_items": [
            {
                "task": "Complete the security audit",
                "owner": "James",
                "deadline": "January 31st",
                "source_sentence": "James, please complete the security audit by January 31st.",
                "source_line": 2,
                "confidence": 0.95,
                "category": "task",
                "context": null,
                "context_source": null
            }
        ],
        "corrections": [],
        "reflection_passed": true,
        "reflection_notes": "All items verified."
    }'''

    compliance_json = '''{
        "compliance_results": [
            {
                "task": "Complete the security audit",
                "owner": "James",
                "deadline": "January 31st",
                "source_sentence": "James, please complete the security audit by January 31st.",
                "source_line": 2,
                "confidence": 0.95,
                "category": "task",
                "context": null,
                "context_source": null,
                "compliant": true,
                "flag": null,
                "policy_reference": null,
                "severity": "none"
            }
        ],
        "total_flags": 0,
        "critical_flags": 0
    }'''

    contradiction_json = '{"contradictions": [], "contradiction_count": 0}'
    email_text = "Subject: Meeting Follow-up\n\nHi team,\n\n1. James — Complete the security audit by January 31st.\n\nBest regards,\nSarah"

    responses = [coord_json, extract_json, retrieval_json, reflection_json, compliance_json, contradiction_json, email_text]
    call_idx = [0]

    def side_effect(messages):
        resp = MagicMock()
        resp.content = responses[min(call_idx[0], len(responses) - 1)]
        call_idx[0] += 1
        return resp

    mock_llm = MagicMock()
    mock_llm.invoke.side_effect = side_effect

    with patch('backend.agents._base.get_llm', return_value=mock_llm), \
         patch('backend.rag.vectorstore.query', new_callable=AsyncMock, return_value=[]), \
         patch('backend.rag.vectorstore.query_memory', new_callable=AsyncMock, return_value=[]), \
         patch('backend.rag.vectorstore.store_memory', new_callable=AsyncMock):

        from backend.pipelines.meeting_pipeline import run_pipeline
        result = await run_pipeline(SAMPLE_TRANSCRIPT, 'test-session-001', 'Test Session')

    assert result.session_id == 'test-session-001'
    assert result.meeting_summary
    assert isinstance(result.action_items, list)
    assert isinstance(result.policy_flags, list)
    assert isinstance(result.contradictions, list)
    assert isinstance(result.audit_trail, list)
    assert result.email_draft
    assert len(result.audit_trail) >= 4  # at least coordinator, extraction, retrieval, email
