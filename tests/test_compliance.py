"""
Tests for the Policy Compliance Agent.
"""
import asyncio
import pytest
from unittest.mock import MagicMock, patch


SAMPLE_ITEMS = [
    {
        "task": "Delete user data within 45 days",
        "owner": "James",
        "deadline": "2024-02-01",
        "source_sentence": "We should complete data deletion in 45 days.",
        "source_line": 5,
        "confidence": 0.88,
        "category": "task",
        "context": None,
        "context_source": None,
    }
]

SAMPLE_POLICY_CHUNKS = [
    "Section 1.1: Data Deletion Requirements — All deletion requests must be completed within 14 days. "
    "The maximum allowable window is 30 days under GDPR Article 17.",
]


@pytest.mark.asyncio
async def test_compliance_flags_gdpr_violation():
    """Compliance agent should flag a 45-day deletion timeline as a GDPR violation."""
    mock_response = MagicMock()
    mock_response.content = '''
    {
        "compliance_results": [
            {
                "task": "Delete user data within 45 days",
                "owner": "James",
                "deadline": "2024-02-01",
                "source_sentence": "We should complete data deletion in 45 days.",
                "source_line": 5,
                "confidence": 0.88,
                "category": "task",
                "context": null,
                "context_source": null,
                "compliant": false,
                "flag": "45-day deletion timeline exceeds GDPR maximum of 30 days",
                "policy_reference": "Section 1.1 — Data Deletion Requirements",
                "severity": "critical"
            }
        ],
        "total_flags": 1,
        "critical_flags": 1
    }
    '''

    with patch('backend.agents.compliance.get_llm') as mock_get_llm:
        mock_llm = MagicMock()
        mock_llm.invoke.return_value = mock_response
        mock_get_llm.return_value = mock_llm

        from backend.agents import compliance
        result = await compliance.run(SAMPLE_ITEMS, SAMPLE_POLICY_CHUNKS)

    assert result['total_flags'] == 1
    assert result['critical_flags'] == 1
    assert result['compliance_results'][0]['compliant'] is False
    assert result['compliance_results'][0]['severity'] == 'critical'
    assert 'GDPR' in result['compliance_results'][0]['flag']


@pytest.mark.asyncio
async def test_compliance_passes_clean_item():
    """Compliance agent should mark a compliant item with severity none."""
    mock_response = MagicMock()
    mock_response.content = '''
    {
        "compliance_results": [
            {
                "task": "Send meeting notes",
                "owner": "Sarah",
                "deadline": null,
                "source_sentence": "Sarah will send meeting notes.",
                "source_line": 1,
                "confidence": 0.9,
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
    }
    '''

    with patch('backend.agents.compliance.get_llm') as mock_get_llm:
        mock_llm = MagicMock()
        mock_llm.invoke.return_value = mock_response
        mock_get_llm.return_value = mock_llm

        from backend.agents import compliance
        result = await compliance.run(
            [{"task": "Send meeting notes", "owner": "Sarah", "source_sentence": "Sarah will send meeting notes.", "source_line": 1, "confidence": 0.9, "category": "task"}],
            []
        )

    assert result['total_flags'] == 0
    assert result['compliance_results'][0]['compliant'] is True
    assert result['compliance_results'][0]['severity'] == 'none'
