import { useEffect, useRef } from 'react';
import { ListTodo, Flag, TrendingUp } from 'lucide-react';

function useCountUp(target, duration = 900) {
  const ref = useRef(null);
  useEffect(() => {
    if (target == null || isNaN(Number(target))) return;
    const num = Number(target);
    const start = performance.now();
    const frame = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.round(eased * num);
      if (ref.current) ref.current.textContent = current;
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, [target, duration]);
  return ref;
}

function StatCard({ icon: Icon, label, value, color, subtitle, delay = 0 }) {
  const isNumeric = value != null && !isNaN(Number(value));
  const numericValue = isNumeric ? Number(value) : null;
  const countRef = useCountUp(numericValue);

  return (
    <div
      className="glass-card card-lift animate-fade-in-up stagger-item"
      style={{
        padding: '22px 24px',
        flex: 1,
        borderTop: `2px solid ${color}`,
        animationDelay: `${delay}ms`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
          background: `${color}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${color}25`,
          boxShadow: `0 4px 14px ${color}20`,
        }}>
          <Icon size={20} color={color} />
        </div>
        <span style={{
          fontSize: 10, fontWeight: 700, color,
          background: `${color}15`, padding: '3px 8px',
          borderRadius: 100, letterSpacing: '0.5px',
          textTransform: 'uppercase',
          border: `1px solid ${color}25`,
        }}>
          Live
        </span>
      </div>

      <div>
        <p style={{ fontSize: 30, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1, letterSpacing: '-0.02em' }}>
          {isNumeric ? <span ref={countRef}>0</span> : (value ?? '—')}
        </p>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6, fontWeight: 500 }}>{label}</p>
        {subtitle && (
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{subtitle}</p>
        )}
      </div>
    </div>
  );
}

export default function MetricCards({ metrics }) {
  const { total_items, flagged_items, avg_confidence } = metrics || {};
  const confPct = avg_confidence != null ? Math.round(avg_confidence * 100) : null;

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <StatCard
        icon={ListTodo}
        label="Action Items"
        value={total_items}
        color="var(--accent)"
        subtitle="Extracted by AI"
        delay={0}
      />
      <StatCard
        icon={Flag}
        label="Policy Flags"
        value={flagged_items}
        color={flagged_items > 0 ? 'var(--warning)' : 'var(--success)'}
        subtitle={flagged_items > 0 ? 'Requires review' : 'All compliant ✓'}
        delay={80}
      />
      <StatCard
        icon={TrendingUp}
        label="Avg Confidence"
        value={confPct}
        color="var(--info)"
        subtitle="Extraction accuracy"
        delay={160}
      />
    </div>
  );
}
