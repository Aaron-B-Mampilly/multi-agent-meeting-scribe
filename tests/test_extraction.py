"""
Tests for the Extraction Agent.
"""
import asyncio
import pytest
from unittest.mock import AsyncMock, MagicMock, patch


SAMPLE_TRANSCRIPT = """
Sarah: Let's make sure James completes the API documentation by Friday January 19th.
James: I'll have it done. I'll also schedule a code review with Lisa for Monday January 22nd.
Sarah: Great. Marcus, please send the client list to Rachel by end of day.
Marcus: Will do.
"""


@pytest.mark.asyncio
async def test_extraction_returns_action_items():
    """Extraction agent should return a dict with action_items list."""
    mock_response = MagicMock()
    mock_response.content = '''
    {
        "action_items": [
            {
                "task": "Complete API documentation",
                "owner": "James",
                "deadline": "Friday January 19th",
                "source_sentence": "James completes the API documentation by Friday January 19th.",
                "source_line": 2,
                "confidence": 0.92,
                "category": "task"
            },
            {
                "task": "Schedule code review with Lisa",
                "owner": "James",
                "deadline": "Monday January 22nd",
                "source_sentence": "I'll also schedule a code review with Lisa for Monday January 22nd.",
                "source_line": 3,
                "confidence": 0.85,
                "category": "task"
            }
        ]
    }
    '''

    with patch('backend.agents.extraction.get_llm') as mock_get_llm:
        mock_llm = MagicMock()
        mock_llm.invoke.return_value = mock_response
        mock_get_llm.return_value = mock_llm

        from backend.agents import extraction
        result = await extraction.run(SAMPLE_TRANSCRIPT)

    assert 'action_items' in result
    assert len(result['action_items']) == 2
    assert result['action_items'][0]['task'] == 'Complete API documentation'
    assert result['action_items'][0]['owner'] == 'James'
    assert result['action_items'][0]['confidence'] >= 0.6


@pytest.mark.asyncio
async def test_extraction_handles_empty_response():
    """Extraction agent should return empty list on malformed LLM response."""
    mock_response = MagicMock()
    mock_response.content = 'I cannot extract any items from this.'

    with patch('backend.agents.extraction.get_llm') as mock_get_llm:
        mock_llm = MagicMock()
        mock_llm.invoke.return_value = mock_response
        mock_get_llm.return_value = mock_llm

        from backend.agents import extraction
        result = await extraction.run("No clear commitments mentioned.")

    assert 'action_items' in result
    assert isinstance(result['action_items'], list)


@pytest.mark.asyncio
async def test_extraction_sets_default_fields():
    """Each action item should have required fields filled with defaults."""
    mock_response = MagicMock()
    mock_response.content = '''
    {
        "action_items": [
            {
                "task": "Send the report",
                "source_sentence": "Please send the report."
            }
        ]
    }
    '''

    with patch('backend.agents.extraction.get_llm') as mock_get_llm:
        mock_llm = MagicMock()
        mock_llm.invoke.return_value = mock_response
        mock_get_llm.return_value = mock_llm

        from backend.agents import extraction
        result = await extraction.run("Please send the report.")

    item = result['action_items'][0]
    assert 'item_id' in item
    assert 'confidence' in item
    assert 'category' in item
    assert item['confidence'] > 0
