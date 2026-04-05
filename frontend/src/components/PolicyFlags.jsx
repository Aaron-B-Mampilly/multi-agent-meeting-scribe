import { AlertTriangle, ShieldAlert, Info, CheckCircle } from 'lucide-react';

const SEVERITY_CONFIG = {
  critical: { icon: ShieldAlert, color: 'var(--danger)', bg: 'var(--danger-dim)', border: 'rgba(239,68,68,0.2)', label: 'CRITICAL' },
  warning:  { icon: AlertTriangle, color: 'var(--warning)', bg: 'var(--warning-dim)', border: 'rgba(245,158,11,0.2)', label: 'WARNING' },
  info:     { icon: Info, color: 'var(--info)', bg: 'var(--info-dim)', border: 'rgba(59,130,246,0.2)', label: 'INFO' },
  none:     { icon: CheckCircle, color: 'var(--success)', bg: 'var(--success-dim)', border: 'rgba(16,185,129,0.2)', label: 'OK' },
};

function PolicyFlagCard({ item, index }) {
  const sev = item.severity || 'none';
  const cfg = SEVERITY_CONFIG[sev] || SEVERITY_CONFIG.info;
  const Icon = cfg.icon;

  return (
    <div
      className="glass-card animate-fade-in stagger-item"
      style={{
        padding: '16px 18px',
        borderColor: cfg.border,
        background: `linear-gradient(135deg, ${cfg.bg}, transparent)`,
      }}
      id={`policy-flag-${index}`}
    >
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${cfg.border}`, flexShrink: 0,
        }}>
          <Icon size={16} color={cfg.color} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className={`badge badge-${sev === 'none' ? 'success' : sev === 'critical' ? 'critical' : sev === 'warning' ? 'warning' : 'info'}`}>
              {cfg.label}
            </span>
            {item.owner && (
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>→ {item.owner}</span>
            )}
          </div>

          <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 6 }}>
            {item.task}
          </p>

          {item.flag && (
            <p style={{ fontSize: 12, color: cfg.color, marginBottom: 6 }}>
              ⚠ {item.flag}
            </p>
          )}

          {item.policy_reference && (
            <div style={{
              marginTop: 8, padding: '6px 10px',
              background: 'rgba(255,255,255,0.03)',
              borderRadius: 6, borderLeft: `2px solid ${cfg.color}`,
            }}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Policy Reference</p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {item.policy_reference}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PolicyFlags({ flags = [] }) {
  const nonCompliant = flags.filter(f => !f.compliant);
  const compliant = flags.filter(f => f.compliant);

  if (!flags.length) return (
    <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No compliance data yet.</p>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {nonCompliant.length > 0 && (
        <p className="section-title" style={{ color: 'var(--danger)' }}>
          {nonCompliant.length} Flag{nonCompliant.length !== 1 ? 's' : ''} Raised
        </p>
      )}
      {nonCompliant.map((item, i) => (
        <PolicyFlagCard key={item.flag_id || i} item={item} index={i} />
      ))}
      {compliant.length > 0 && (
        <>
          <p className="section-title" style={{ marginTop: 8, color: 'var(--success)' }}>
            {compliant.length} Compliant
          </p>
          {compliant.map((item, i) => (
            <PolicyFlagCard key={item.flag_id || i} item={item} index={nonCompliant.length + i} />
          ))}
        </>
      )}
    </div>
  );
}
