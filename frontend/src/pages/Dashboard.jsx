import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RefreshCw, Zap, Clock, Sparkles, BarChart2 } from 'lucide-react';
import UploadPanel from '../components/UploadPanel';
import AgentPipeline from '../components/AgentPipeline';
import ActionItems from '../components/ActionItems';
import PolicyFlags from '../components/PolicyFlags';
import EmailDraft from '../components/EmailDraft';
import AuditTrail from '../components/AuditTrail';
import ContradictionPanel from '../components/ContradictionPanel';
import MetricCards from '../components/MetricCards';
import MeetingChat from '../components/MeetingChat';
import SentimentPanel from '../components/SentimentPanel';
import { toast } from '../components/Toast';
import {
  runPipeline,
  getPipelineStatus,
  getResults,
  getEmail,
} from '../api/client';

const TABS = [
  { label: 'Action Items', icon: '✅' },
  { label: 'Policy Flags', icon: '🚩' },
  { label: 'Email Draft', icon: '✉️' },
  { label: 'Contradictions', icon: '⚡' },
  { label: 'Audit Log', icon: '📋' },
  { label: 'Chat', icon: '💬' },
  { label: 'Sentiment', icon: '🎭' },
];

const STEPS = ['Upload', 'Configure', 'Run', 'Results'];

function LiveClock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
      {time}
    </span>
  );
}

function StepBar({ currentStep }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 28 }}>
      {STEPS.map((step, i) => {
        const state = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending';
        return (
          <div key={step} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                background: state === 'done'
                  ? 'linear-gradient(135deg, #059669, var(--success))'
                  : state === 'active'
                  ? 'linear-gradient(135deg, #7c3aed, var(--accent))'
                  : 'rgba(255,255,255,0.05)',
                border: state === 'pending' ? '1px solid var(--glass-border)' : 'none',
                color: state === 'pending' ? 'var(--text-muted)' : 'white',
                boxShadow: state === 'active' ? '0 0 16px rgba(167,139,250,0.5)' : 'none',
                transition: 'all 0.4s ease',
              }}>
                {state === 'done' ? '✓' : i + 1}
              </div>
              <span style={{
                fontSize: 11, fontWeight: 600,
                color: state === 'done' ? 'var(--success)' : state === 'active' ? 'var(--accent)' : 'var(--text-muted)',
                textTransform: 'uppercase', letterSpacing: '0.5px',
              }}>{step}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: 2, margin: '0 8px', marginTop: '-18px',
                background: i < currentStep
                  ? 'linear-gradient(90deg, var(--success), #059669)'
                  : 'var(--glass-border)',
                borderRadius: 2,
                transition: 'background 0.5s ease',
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const [transcriptMeta, setTranscriptMeta] = useState(null);
  const [sessionName, setSessionName] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [pipelineStatus, setPipelineStatus] = useState(null);
  const [results, setResults] = useState(null);
  const [emailData, setEmailData] = useState(null);
  const [running, setRunning] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const pollRef = useRef(null);

  const currentStep = results ? 3 : running ? 2 : transcriptMeta ? 1 : 0;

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
            toast('Pipeline complete! Results are ready.', 'success');
          } else {
            toast('Pipeline failed. Check audit log for details.', 'error');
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
      toast('Please upload a transcript first.', 'warn');
      return;
    }
    setRunning(true);
    setResults(null);
    setEmailData(null);
    setPipelineStatus({ status: 'running', current_agent: 'coordinator', agents_completed: [], progress_pct: 0 });
    toast('AI pipeline started — 6 agents are running…', 'info');

    try {
      const name = sessionName || `Session ${new Date().toLocaleTimeString()}`;
      const { data } = await runPipeline(transcriptMeta.file_id, name);
      setSessionId(data.session_id);
      startPolling(data.session_id);
    } catch (err) {
      toast(`Failed to start pipeline: ${err.response?.data?.detail || err.message}`, 'error');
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
    setSessionName('');
    toast('Session cleared. Ready for a new transcript.', 'info');
  };

  const getAvgConfidence = (items) => {
    if (!items || !items.length) return null;
    const valid = items.filter(i => i.confidence != null);
    if (!valid.length) return null;
    return valid.reduce((acc, i) => acc + i.confidence, 0) / valid.length;
  };

  const metrics = results ? {
    total_items: results.action_items?.length ?? 0,
    flagged_items: results.policy_flags?.length ?? 0,
    avg_confidence: getAvgConfidence(results.action_items),
  } : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      {/* ── Page header ───────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div className="animate-fade-in-up">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <Sparkles size={16} color="var(--accent)" />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '1px' }}>
              AI Meeting Intelligence
            </span>
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            Meeting <span className="gradient-text">Scribe</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.6 }}>
            Upload a transcript → run the 6-agent pipeline → get actionable insights instantly
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 14px', borderRadius: 10,
            background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
          }}>
            <Clock size={13} color="var(--text-muted)" />
            <LiveClock />
          </div>
          {results && (
            <button className="btn btn-ghost animate-pop-in" onClick={handleReset} id="btn-reset">
              <RefreshCw size={14} />
              New Session
            </button>
          )}
        </div>
      </div>

      {/* ── Step indicator bar ───────────────────────────── */}
      <StepBar currentStep={currentStep} />

      {/* ── Metrics (post-run) ───────────────────────────── */}
      {metrics && (
        <div className="animate-fade-in-up">
          <MetricCards metrics={metrics} />
        </div>
      )}

      {/* ── Main layout ──────────────────────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: results ? '1fr 1.6fr' : '400px 1fr',
        gap: 22,
        alignItems: 'start',
      }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Upload panel */}
          {!results && (
            <div className="glass-card animate-slide-in-left" style={{ padding: '22px 26px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: 'var(--accent-dim)', border: '1px solid rgba(167,139,250,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14,
                }}>📁</div>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Upload Files</p>
              </div>
              <UploadPanel onTranscriptUploaded={(meta) => {
                setTranscriptMeta(meta);
                toast(`Transcript indexed — ${meta.chunks_created} chunks ready.`, 'success');
              }} />
            </div>
          )}

          {/* Session config + Run */}
          {(transcriptMeta || results) && (
            <div className="glass-card animate-slide-in-left" style={{ padding: '22px 26px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: results ? 'var(--success-dim)' : 'var(--accent-dim)',
                  border: `1px solid ${results ? 'rgba(16,185,129,0.2)' : 'rgba(167,139,250,0.2)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14,
                }}>
                  {results ? '🎯' : '⚡'}
                </div>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {results ? 'Session Summary' : 'Run Pipeline'}
                </p>
              </div>

              {!results && (
                <>
                  <input
                    className="input"
                    placeholder="Session name (optional)"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    style={{ marginBottom: 14 }}
                    id="input-session-name"
                  />
                  <button
                    className="btn btn-primary"
                    onClick={handleRun}
                    disabled={running || !transcriptMeta}
                    style={{ width: '100%', justifyContent: 'center', padding: '13px 20px', fontSize: 14 }}
                    id="btn-run-pipeline"
                  >
                    {running
                      ? <><RefreshCw size={15} className="animate-spin" /> Agents Running…</>
                      : <><Zap size={15} /> Run AI Pipeline</>}
                  </button>
                  {transcriptMeta && (
                    <div style={{
                      marginTop: 12, padding: '10px 14px',
                      background: 'rgba(167,139,250,0.06)', borderRadius: 10,
                      border: '1px solid rgba(167,139,250,0.15)',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      <span style={{ fontSize: 16 }}>📄</span>
                      <div>
                        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{transcriptMeta.filename}</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {transcriptMeta.word_count?.toLocaleString()} words · {transcriptMeta.chunks_created} chunks
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {results && (
                <div>
                  <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 6 }}>Session ID</p>
                  <p style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent)', marginBottom: 14, wordBreak: 'break-all' }}>
                    {sessionId}
                  </p>
                  <div className="divider" />
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                    {results.meeting_summary}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Agent pipeline status */}
          {(pipelineStatus || running) && <AgentPipeline status={pipelineStatus} />}
        </div>

        {/* Right column — Results */}
        {(results || running) && (
          <div className="animate-slide-in-right" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {results ? (
              <>
                {/* Tab bar */}
                <div style={{
                  display: 'flex', gap: 3,
                  background: 'rgba(255,255,255,0.02)',
                  borderRadius: 14, padding: 5,
                  border: '1px solid var(--glass-border)',
                }}>
                  {TABS.map((tab, i) => (
                    <button
                      key={tab.label}
                      onClick={() => setActiveTab(i)}
                      id={`tab-${tab.label.toLowerCase().replace(/ /g, '-')}`}
                      style={{
                        flex: 1, padding: '8px 6px',
                        borderRadius: 10, cursor: 'pointer',
                        fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        background: activeTab === i
                          ? 'linear-gradient(135deg, rgba(167,139,250,0.18), rgba(129,140,248,0.12))'
                          : 'transparent',
                        color: activeTab === i ? 'var(--accent)' : 'var(--text-muted)',
                        transition: 'all 0.2s ease',
                        boxShadow: activeTab === i ? '0 2px 8px rgba(167,139,250,0.15)' : 'none',
                        border: activeTab === i ? '1px solid rgba(167,139,250,0.2)' : '1px solid transparent',
                      }}
                    >
                      <span style={{ marginRight: 4 }}>{tab.icon}</span>
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab content */}
                <div className="animate-fade-in" key={activeTab}>
                  {activeTab === 0 && <ActionItems items={results.action_items} />}
                  {activeTab === 1 && <PolicyFlags flags={results.action_items} />}
                  {activeTab === 2 && <EmailDraft emailData={emailData} />}
                  {activeTab === 3 && <ContradictionPanel contradictions={results.contradictions} />}
                  {activeTab === 4 && <AuditTrail entries={results.audit_trail} />}
                  {activeTab === 5 && <MeetingChat fileId={transcriptMeta?.file_id} />}
                  {activeTab === 6 && <SentimentPanel sentiments={results.speaker_sentiments} />}
                </div>
              </>
            ) : (
              <div className="glass-card" style={{ padding: '60px 40px', textAlign: 'center' }}>
                <div className="empty-icon" style={{ margin: '0 auto 20px', fontSize: 32 }}>⚡</div>
                <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
                  Agents Processing…
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.6 }}>
                  Your transcript is being analyzed by 6 specialized AI agents.<br />
                  Results will appear here automatically.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Empty state (no transcript yet) */}
        {!transcriptMeta && !running && !results && (
          <div className="glass-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div className="empty-state">
              <div className="empty-icon" style={{ fontSize: 32 }}>🤖</div>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                  6-Agent Meeting Intelligence
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 340, lineHeight: 1.7 }}>
                  Upload a meeting transcript on the left to activate the AI pipeline. All processing runs locally via Ollama — no cloud, complete privacy.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
                {['Coordinator', 'Extraction', 'Retrieval', 'Reflection', 'Compliance', 'Email'].map(name => (
                  <span key={name} className="badge badge-accent">{name}</span>
                ))}
              </div>
            </div>
            <div style={{ borderTop: '1px solid var(--glass-border)', padding: '16px 28px' }}>
              <div style={{ display: 'flex', gap: 24, justifyContent: 'center' }}>
                {[
                  { icon: '📋', label: 'Action Items' },
                  { icon: '🚩', label: 'Policy Flags' },
                  { icon: '✉️', label: 'Email Drafts' },
                  { icon: '📊', label: 'Audit Trail' },
                ].map(({ icon, label }) => (
                  <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 22 }}>{icon}</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
