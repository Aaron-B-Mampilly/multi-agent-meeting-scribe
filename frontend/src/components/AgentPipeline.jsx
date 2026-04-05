import { useEffect, useRef } from 'react';
import { CheckCircle, Circle, Loader, AlertTriangle } from 'lucide-react';

const AGENTS = [
  { id: 'coordinator', label: 'Coordinator', desc: 'Decomposes transcript' },
  { id: 'extraction', label: 'Extraction', desc: 'Finds action items' },
  { id: 'retrieval', label: 'Retrieval', desc: 'RAG context lookup' },
  { id: 'reflection', label: 'Reflection', desc: 'Verifies & corrects' },
  { id: 'compliance', label: 'Compliance', desc: 'Policy check' },
  { id: 'email', label: 'Email', desc: 'Drafts follow-up' },
];

export default function AgentPipeline({ status }) {
  const { current_agent, agents_completed = [], status: pipelineStatus, progress_pct = 0 } = status || {};

  const getAgentState = (agentId) => {
    if (agents_completed.includes(agentId)) return 'done';
    if (agentId === current_agent) return 'active';
    if (pipelineStatus === 'failed' && agentId === current_agent) return 'error';
    return 'pending';
  };

  return (
    <div className="glass-card" style={{ padding: '20px 24px' }}>
      {/* Progress bar */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            Agent Pipeline
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {pipelineStatus === 'completed' ? '✓ Complete' :
             pipelineStatus === 'failed' ? '✗ Failed' :
             pipelineStatus === 'running' ? `${progress_pct ?? 0}%` : 'Waiting…'}
          </span>
        </div>
        <div className="confidence-bar-track">
          <div
            className="confidence-bar-fill"
            style={{
              width: `${progress_pct ?? 0}%`,
              background: pipelineStatus === 'failed'
                ? 'var(--danger)'
                : 'linear-gradient(90deg, var(--accent), #7c3aed)',
            }}
          />
        </div>
      </div>

      {/* Agent steps */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {AGENTS.map((agent, i) => {
          const state = getAgentState(agent.id);
          return (
            <div
              key={agent.id}
              className={`animate-fade-in stagger-item`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 10,
                background: state === 'active'
                  ? 'rgba(167,139,250,0.08)'
                  : state === 'done'
                  ? 'rgba(16,185,129,0.04)'
                  : 'rgba(255,255,255,0.02)',
                border: `1px solid ${
                  state === 'active'
                    ? 'rgba(167,139,250,0.25)'
                    : state === 'done'
                    ? 'rgba(16,185,129,0.15)'
                    : 'transparent'
                }`,
                transition: 'all 0.3s ease',
              }}
            >
              {/* Step number / icon */}
              <div style={{
                width: 28, height: 28,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '50%',
                background: state === 'done'
                  ? 'var(--success-dim)'
                  : state === 'active'
                  ? 'var(--accent-dim)'
                  : 'rgba(255,255,255,0.04)',
                flexShrink: 0,
              }}>
                {state === 'done' && <CheckCircle size={14} color="var(--success)" />}
                {state === 'active' && <Loader size={14} color="var(--accent)" className="animate-spin" />}
                {state === 'pending' && <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</span>}
                {state === 'error' && <AlertTriangle size={14} color="var(--danger)" />}
              </div>

              {/* Label */}
              <div style={{ flex: 1 }}>
                <p style={{
                  fontSize: 13,
                  fontWeight: state === 'active' ? 600 : 500,
                  color: state === 'done'
                    ? 'var(--success)'
                    : state === 'active'
                    ? 'var(--accent)'
                    : 'var(--text-muted)',
                }}>
                  {agent.label}
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                  {agent.desc}
                </p>
              </div>

              {/* Active glow dot */}
              {state === 'active' && (
                <div style={{ position: 'relative', width: 8, height: 8, flexShrink: 0 }}>
                  <div style={{
                    position: 'absolute', inset: 0,
                    borderRadius: '50%', background: 'var(--accent)',
                    animation: 'pulse-glow 1.5s ease-in-out infinite',
                  }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
