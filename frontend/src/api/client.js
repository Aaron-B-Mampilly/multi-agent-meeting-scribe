import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 120000, // 2 min for long LLM calls
});

// ── Health ──────────────────────────────────────────────────
export const getHealth = () => api.get('/health');

// ── Upload ──────────────────────────────────────────────────
export const uploadTranscript = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/upload/transcript', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const uploadPolicy = (file, category = 'compliance') => {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);
  return api.post('/upload/policy', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const uploadDocument = (file, docType = 'report') => {
  const form = new FormData();
  form.append('file', file);
  form.append('doc_type', docType);
  return api.post('/upload/document', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const listDocuments = () => api.get('/upload/documents');

export const deleteDocument = (fileId) => api.delete(`/upload/document/${fileId}`);

// ── Pipeline ─────────────────────────────────────────────────
export const runPipeline = (transcriptId, sessionName) =>
  api.post('/pipeline/run', { transcript_id: transcriptId, session_name: sessionName });

export const runPipelineSync = (transcriptText, sessionName) =>
  api.post('/pipeline/run/sync', { transcript_text: transcriptText, session_name: sessionName });

export const getPipelineStatus = (sessionId) =>
  api.get(`/pipeline/status/${sessionId}`);

export const listSessions = () => api.get('/pipeline/sessions');

export const deletePipelineSession = (sessionId) =>
  api.delete(`/pipeline/session/${sessionId}`);

// ── Results ──────────────────────────────────────────────────
export const getResults = (sessionId) => api.get(`/results/${sessionId}`);

export const getActionItems = (sessionId) => api.get(`/results/${sessionId}/action-items`);

export const getPolicyFlags = (sessionId) => api.get(`/results/${sessionId}/policy-flags`);

export const getContradictions = (sessionId) => api.get(`/results/${sessionId}/contradictions`);

export const getEmail = (sessionId) => api.get(`/results/${sessionId}/email`);

export const getAudit = (sessionId) => api.get(`/results/${sessionId}/audit`);

export const updateActionItem = (sessionId, itemId, body) =>
  api.patch(`/results/${sessionId}/action-items/${itemId}`, body);

// ── History ──────────────────────────────────────────────────
export const getHistory = () => api.get('/history/sessions');

export const searchHistory = (query) =>
  api.get('/history/search', { params: { q: query } });

export const getAllContradictions = () => api.get('/history/contradictions');

export const deleteHistorySession = (sessionId) =>
  api.delete(`/history/session/${sessionId}`);

// ── Evaluation ───────────────────────────────────────────────
export const runBertScore = (sessionId, referenceSummary) =>
  api.post('/eval/bertscore', { session_id: sessionId, reference_summary: referenceSummary });

export const getMetrics = (sessionId) => api.get(`/eval/metrics/${sessionId}`);

// ── Chat ─────────────────────────────────────────────────────
export const chatWithMeeting = (fileId, message, history) =>
  api.post('/chat/ask', { file_id: fileId, message, history });

export default api;
