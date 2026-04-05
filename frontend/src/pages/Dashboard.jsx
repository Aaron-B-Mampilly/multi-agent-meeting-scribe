import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RefreshCw, Zap } from 'lucide-react';
import UploadPanel from '../components/UploadPanel';
import AgentPipeline from '../components/AgentPipeline';
import ActionItems from '../components/ActionItems';
import PolicyFlags from '../components/PolicyFlags';
import EmailDraft from '../components/EmailDraft';
import AuditTrail from '../components/AuditTrail';
import ContradictionPanel from '../components/ContradictionPanel';
import MetricCards from '../components/MetricCards';
import {
  runPipeline,
  getPipelineStatus,
  getResults,
  getEmail,
} from '../api/client';

const TABS = ['Action Items', 'Policy Flags', 'Email Draft', 'Contradictions', 'Audit Log'];

export default function Dashboard() {
  const [transcriptMeta, setTranscriptMeta] = useState(null); // { file_id, filename, word_count }
  const [sessionName, setSessionName] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [pipelineStatus, setPipelineStatus] = useState(null);
  const [results, setResults] = useState(null);
  const [emailData, setEmailData] = useState(null);
  const [running, setRunning] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  const startPolling = useCallback((sId) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const { data: status } = await getPipelineStatus(sId);
        setPipelineStatus(status);
        if (status.status === 'completed' || status.status === 'failed') {
          stopPolling();
          setRunning(false);
          if (status.status === 'completed') {
            const { data: res } = await getResults(sId);
            setResults(res);
            const { data: email } = await getEmail(sId);
            setEmailData(email);
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 1500);
  }, []);

  useEffect(() => () => stopPolling(), []);

  const handleRun = async () => {
    if (!transcriptMeta?.file_id) {
      setError('Please upload a transcript first.');
      return;
    }
    setError('');
    setRunning(true);
    setResults(null);
    setEmailData(null);
    setPipelineStatus({ status: 'running', current_agent: 'coordinator', agents_completed: [], progress_pct: 0 });

    try {
      const name = sessionName || `Session ${new Date().toLocaleTimeString()}`;
      const { data } = await runPipeline(transcriptMeta.file_id, name);
      setSessionId(data.session_id);
      startPolling(data.session_id);
    } catch (err) {
      setError(`Failed to start pipeline: ${err.response?.data?.detail || err.message}`);
      setRunning(false);
      setPipelineStatus(null);
    }
  };

  const handleReset = () => {
    stopPolling();
    setTranscriptMeta(null);
    setSessionId(null);
    setPipelineStatus(null);
    setResults(null);
    setEmailData(null);
    setRunning(false);
    setError('');
    setSessionName('');
  };

  const metrics = results ? {
    total_items: results.action_items?.length ?? 0,
    flagged_items: results.policy_flags?.length ?? 0,
    avg_confidence: results.metrics?.avg_confidence ?? null,
  } : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>
            Meeting Scribe
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
            Upload a transcript → run the 6-agent pipeline → get results instantly
          </p>
        </div>
        {results && (
          <button className="btn btn-ghost" onClick={handleReset} id="btn-reset">
            <RefreshCw size={14} /> New Session
          </button>
        )}
      </div>

      {error && (
        <div className="glass-card" style={{ padding: '12px 16px', borderColor: 'rgba(239,68,68,0.3)', background: 'var(--danger-dim)' }}>
          <span style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</span>
        </div>
      )}

      {/* Metrics (post-run) */}
      {metrics && <MetricCards metrics={metrics} />}

      {/* Main layout */}
      <div style={{ display: 'grid', gridTemplateColumns: results ? '1fr 1fr' : '380px 1fr', gap: 20 }}>

        {/* Left — Upload + Run */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!results && (
            <div className="glass-card" style={{ padding: '20px 24px' }}>
              <p className="section-title" style={{ marginBottom: 16 }}>1. Upload Files</p>
              <UploadPanel onTranscriptUploaded={setTranscriptMeta} />
            </div>
          )}

          {/* Session name + run button */}
          {(transcriptMeta || results) && (
            <div className="glass-card" style={{ padding: '20px 24px' }}>
              <p className="section-title" style={{ marginBottom: 12 }}>{results ? 'Session' : '2. Run Pipeline'}</p>
              {!results && (
                <>
                  <input
                    className="input"
                    placeholder="Session name (optional)"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    style={{ marginBottom: 12 }}
                    id="input-session-name"
                  />
                  <button
                    className="btn btn-primary"
                    onClick={handleRun}
                    disabled={running || !transcriptMeta}
                    style={{ width: '100%', justifyContent: 'center' }}
                    id="btn-run-pipeline"
                  >
                    {running ? <RefreshCw size={14} className="animate-spin" /> : <Zap size={14} />}
                    {running ? 'Agents running…' : 'Run AI Pipeline'}
                  </button>
                </>
              )}
              {results && (
                <div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Session ID</p>
                  <p style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent)', marginTop: 2 }}>
                    {sessionId}
                  </p>
                  <div className="divider" />
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {results.meeting_summary}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Agent Pipeline status */}
          {(pipelineStatus || running) && (
            <AgentPipeline status={pipelineStatus} />
          )}
        </div>

        {/* Right — Results */}
        {(results || running) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {results ? (
              <>
                {/* Tabs */}
                <div style={{ display: 'flex', gap: 4, background: 'var(--glass-bg)', borderRadius: 10, padding: 4 }}>
                  {TABS.map((tab, i) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(i)}
                      id={`tab-${tab.toLowerCase().replace(/ /g, '-')}`}
                      style={{
                        flex: 1, padding: '7px 4px', borderRadius: 7, border: 'none', cursor: 'pointer',
                        fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        background: activeTab === i ? 'rgba(167,139,250,0.15)' : 'transparent',
                        color: activeTab === i ? 'var(--accent)' : 'var(--text-muted)',
                        transition: 'all 0.2s',
                      }}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Tab content */}
                {activeTab === 0 && <ActionItems items={results.action_items} />}
                {activeTab === 1 && <PolicyFlags flags={results.action_items} />}
                {activeTab === 2 && <EmailDraft emailData={emailData} />}
                {activeTab === 3 && <ContradictionPanel contradictions={results.contradictions} />}
                {activeTab === 4 && <AuditTrail entries={results.audit_trail} />}
              </>
            ) : (
              <div className="glass-card" style={{ padding: '40px', textAlign: 'center', flex: 1 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>⚡</div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                  Agents are processing your transcript…
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
                  Results will appear here when complete.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!transcriptMeta && !running && !results && (
          <div className="glass-card" style={{ padding: '60px 40px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              6-Agent Meeting Intelligence
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 320, lineHeight: 1.6 }}>
              Upload a meeting transcript to activate the AI pipeline. All processing happens locally via Ollama — no cloud, no cost.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
