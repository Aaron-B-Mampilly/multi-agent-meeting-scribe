import { Terminal } from 'lucide-react';

const AGENT_COLORS = {
  coordinator: 'var(--accent)',
  extraction: 'var(--info)',
  retrieval: 'var(--warning)',
  reflection: 'var(--success)',
  compliance: 'var(--danger)',
  email: '#a855f7',
};

function formatTime(timestamp) {
  if (!timestamp) return '';
  try {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

export default function AuditTrail({ entries = [] }) {
  if (!entries.length) return (
    <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
      <Terminal size={28} color="var(--text-muted)" style={{ margin: '0 auto 8px' }} />
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Audit log will populate as agents run.</p>
    </div>
  );

  return (
    <div className="glass-card" style={{ padding: '16px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Terminal size={14} color="var(--accent)" />
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>MEP Audit Trail</span>
        <span className="badge badge-muted" style={{ marginLeft: 'auto' }}>{entries.length} entries</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {entries.map((entry, i) => {
          const agentColor = AGENT_COLORS[entry.agent] || 'var(--text-muted)';
          return (
            <div
              key={i}
              className="animate-slide-in"
              style={{
                display: 'grid',
                gridTemplateColumns: '80px 90px 1fr',
                gap: '8px 12px',
                padding: '8px 0',
                borderBottom: i < entries.length - 1 ? '1px solid var(--glass-border)' : 'none',
                alignItems: 'start',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
              }}
            >
              <span style={{ color: 'var(--text-muted)' }}>{formatTime(entry.timestamp)}</span>
              <span style={{
                color: agentColor, fontWeight: 600,
                background: `${agentColor}15`,
                padding: '1px 6px', borderRadius: 4,
                fontSize: 11, textAlign: 'center',
              }}>
                [{entry.agent}]
              </span>
              <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', lineHeight: 1.4 }}>
                <span style={{ color: agentColor }}>{entry.action}</span>
                {entry.detail && (
                  <span style={{ color: 'var(--text-muted)' }}> — {entry.detail}</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
