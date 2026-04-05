import { ListTodo, Flag, TrendingUp } from 'lucide-react';

function StatCard({ icon: Icon, label, value, color, subtitle }) {
  return (
    <div className="glass-card" style={{
      padding: '20px 24px',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      flex: 1,
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 12, flexShrink: 0,
        background: `${color}20`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: `1px solid ${color}30`,
      }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <p style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
          {value ?? '—'}
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</p>
        {subtitle && (
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</p>
        )}
      </div>
    </div>
  );
}

export default function MetricCards({ metrics }) {
  const { total_items, flagged_items, avg_confidence } = metrics || {};

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <StatCard
        icon={ListTodo}
        label="Action Items"
        value={total_items}
        color="var(--accent)"
        subtitle="Extracted by AI"
      />
      <StatCard
        icon={Flag}
        label="Policy Flags"
        value={flagged_items}
        color={flagged_items > 0 ? 'var(--warning)' : 'var(--success)'}
        subtitle={flagged_items > 0 ? 'Requires review' : 'All compliant'}
      />
      <StatCard
        icon={TrendingUp}
        label="Avg Confidence"
        value={avg_confidence != null ? `${Math.round(avg_confidence * 100)}%` : null}
        color="var(--info)"
        subtitle="Extraction accuracy"
      />
    </div>
  );
}
