import { CheckCircle, Loader, AlertTriangle, Brain, Search, Shield, MessageSquare, RotateCcw, Zap } from 'lucide-react';

const AGENTS = [
  { id: 'coordinator',  label: 'Coordinator',  desc: 'Decomposes transcript & assigns tasks', icon: Brain,         color: '#a78bfa' },
  { id: 'extraction',   label: 'Extraction',   desc: 'Identifies action items & owners',    icon: Search,         color: '#818cf8' },
  { id: 'retrieval',    label: 'Retrieval',    desc: 'RAG context from vector store',       icon: Search,         color: '#3b82f6' },
  { id: 'reflection',   label: 'Reflection',   desc: 'Verifies & corrects results',         icon: RotateCcw,      color: '#10b981' },
  { id: 'compliance',   label: 'Compliance',   desc: 'Checks against company policies',     icon: Shield,         color: '#f59e0b' },
  { id: 'email',        label: 'Email Agent',  desc: 'Drafts follow-up email',              icon: MessageSquare,  color: '#ef4444' },
];

export default function AgentPipeline({ status }) {
  const { current_agent, agents_completed = [], status: pipelineStatus, progress_pct = 0 } = status || {};

  const getAgentState = (agentId) => {
    if (agents_completed.includes(agentId)) return 'done';
    if (agentId === current_agent) return pipelineStatus === 'failed' ? 'error' : 'active';
    return 'pending';
  };

  const isComplete = pipelineStatus === 'completed';
  const isFailed = pipelineStatus === 'failed';

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '20px 22px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Zap size={15} color="var(--accent)" />
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Agent Pipeline</span>
        </div>
        <span style={{
          fontSize: 12, fontWeight: 700,
          fontFamily: 'var(--font-mono)',
          color: isComplete ? 'var(--success)' : isFailed ? 'var(--danger)' : 'var(--accent)',
          background: isComplete ? 'var(--success-dim)' : isFailed ? 'var(--danger-dim)' : 'var(--accent-dim)',
          padding: '3px 10px', borderRadius: 100,
          border: `1px solid ${isComplete ? 'rgba(16,185,129,0.25)' : isFailed ? 'rgba(239,68,68,0.25)' : 'rgba(167,139,250,0.25)'}`,
        }}>
          {isComplete ? '✓ Complete' : isFailed ? '✗ Failed' : `${Math.round(progress_pct ?? 0)}%`}
        </span>
      </div>

      {/* Progress bar */}
      <div className="confidence-bar-track" style={{ marginBottom: 18, height: 6 }}>
        <div
          className="confidence-bar-fill"
          style={{
            width: `${progress_pct ?? 0}%`,
            background: isFailed
              ? 'var(--danger)'
              : isComplete
              ? 'linear-gradient(90deg, #059669, var(--success))'
              : 'linear-gradient(90deg, #7c3aed, var(--accent), #818cf8)',
          }}
        />
      </div>

      {/* Agent steps */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {AGENTS.map((agent, i) => {
          const state = getAgentState(agent.id);
          const Icon = agent.icon;
          const isActive = state === 'active';
          const isDone = state === 'done';
          const isPending = state === 'pending';

          return (
            <div
              key={agent.id}
              className="animate-fade-in stagger-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: isActive ? '12px 14px' : '9px 14px',
                borderRadius: 12,
                background: isDone
                  ? 'rgba(16,185,129,0.04)'
                  : isActive
                  ? `rgba(${agent.color === '#a78bfa' ? '167,139,250' : agent.color === '#818cf8' ? '129,140,248' : '167,139,250'},0.07)`
                  : 'transparent',
                border: `1px solid ${
                  isDone ? 'rgba(16,185,129,0.12)' :
                  isActive ? `${agent.color}35` :
                  'transparent'
                }`,
                transition: 'all 0.35s cubic-bezier(0.4,0,0.2,1)',
              }}
            >
              {/* Icon circle */}
              <div style={{
                width: 32, height: 32,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '50%',
                background: isDone
                  ? 'var(--success-dim)'
                  : isActive
                  ? `${agent.color}18`
                  : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isDone ? 'rgba(16,185,129,0.2)' : isActive ? `${agent.color}40` : 'rgba(255,255,255,0.06)'}`,
                flexShrink: 0,
                transition: 'all 0.3s ease',
                boxShadow: isActive ? `0 0 12px ${agent.color}40` : 'none',
              }}>
                {isDone && <CheckCircle size={15} color="var(--success)" />}
                {isActive && <Loader size={15} color={agent.color} className="animate-spin" />}
                {isPending && <Icon size={14} color="var(--text-muted)" />}
                {state === 'error' && <AlertTriangle size={14} color="var(--danger)" />}
              </div>

              {/* Text */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <p style={{
                    fontSize: 13,
                    fontWeight: isActive ? 700 : isDone ? 500 : 400,
                    color: isDone ? 'var(--success)' : isActive ? agent.color : 'var(--text-muted)',
                    transition: 'color 0.3s ease',
                  }}>
                    {agent.label}
                  </p>
                  {isActive && (
                    <span style={{
                      fontSize: 10, fontWeight: 600,
                      color: agent.color,
                      background: `${agent.color}15`,
                      padding: '1px 7px', borderRadius: 100,
                      letterSpacing: '0.3px', textTransform: 'uppercase',
                      animation: 'fade-in 0.3s ease both',
                    }}>Running</span>
                  )}
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1, lineHeight: 1.4 }}>
                  {agent.desc}
                </p>
              </div>

              {/* Active pulse dot */}
              {isActive && (
                <div style={{ position: 'relative', width: 8, height: 8, flexShrink: 0 }}>
                  <div style={{
                    position: 'absolute', inset: 0, borderRadius: '50%',
                    background: agent.color,
                  }} />
                  <div style={{
                    position: 'absolute', inset: 0, borderRadius: '50%',
                    background: agent.color,
                    animation: 'ping 1.4s cubic-bezier(0,0,0.2,1) infinite',
                  }} />
                </div>
              )}

              {/* Done tick */}
              {isDone && (
                <span style={{ fontSize: 14, color: 'var(--success)', flexShrink: 0 }}>✓</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
