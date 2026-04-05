import { GitCompare } from 'lucide-react';

export default function ContradictionPanel({ contradictions = [] }) {
  if (!contradictions.length) return (
    <div className="glass-card" style={{ padding: '32px', textAlign: 'center' }}>
      <GitCompare size={28} color="var(--success)" style={{ margin: '0 auto 8px' }} />
      <p style={{ color: 'var(--success)', fontSize: 14, fontWeight: 500 }}>No contradictions detected</p>
      <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
        No conflicts found with past meeting decisions.
      </p>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {contradictions.map((c, i) => (
        <div
          key={c.contradiction_id || i}
          className="glass-card animate-fade-in stagger-item"
          style={{
            padding: '16px 18px',
            borderColor: 'rgba(239,68,68,0.2)',
            background: 'linear-gradient(135deg, rgba(239,68,68,0.05), transparent)',
          }}
          id={`contradiction-${i}`}
        >
          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <GitCompare size={16} color="var(--danger)" />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>
              Conflict Detected
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto', fontFamily: 'var(--font-mono)' }}>
              vs. {c.conflicting_session_id?.slice(0, 8)}…
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ padding: '10px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: 8, border: '1px solid rgba(239,68,68,0.15)' }}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Current Meeting</p>
              <p style={{ fontSize: 13, color: 'var(--text-primary)' }}>{c.current_task}</p>
            </div>
            <div style={{ padding: '10px 12px', background: 'rgba(100,116,139,0.1)', borderRadius: 8, border: '1px solid rgba(100,116,139,0.15)' }}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Past Decision</p>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{c.conflicting_task}</p>
            </div>
          </div>

          <p style={{
            marginTop: 12, fontSize: 12, color: 'var(--text-muted)',
            borderTop: '1px solid var(--glass-border)', paddingTop: 10,
          }}>
            💬 {c.explanation}
          </p>
        </div>
      ))}
    </div>
  );
}
