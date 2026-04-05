import { useState } from 'react';
import { User, Clock, Tag, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

const CATEGORY_COLORS = {
  task: 'accent',
  decision: 'info',
  follow_up: 'warning',
  commitment: 'success',
};

const SEVERITY_PRIORITY = { critical: 0, warning: 1, info: 2, none: 3 };

function ConfidenceBar({ value }) {
  const pct = Math.round(value * 100);
  const color = pct >= 80 ? 'var(--success)' : pct >= 60 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div className="confidence-bar-track" style={{ flex: 1 }}>
        <div className="confidence-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span style={{ fontSize: 11, color, fontWeight: 600, minWidth: 32 }}>{pct}%</span>
    </div>
  );
}

function ActionItemCard({ item, index }) {
  const [expanded, setExpanded] = useState(false);
  const category = item.category || 'task';
  const badgeClass = `badge badge-${CATEGORY_COLORS[category] || 'muted'}`;

  return (
    <div
      className={`glass-card animate-fade-in stagger-item`}
      style={{ padding: '16px 18px', cursor: 'pointer' }}
      onClick={() => setExpanded((e) => !e)}
      id={`action-item-${index}`}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/* Index bubble */}
        <div style={{
          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
          background: 'var(--accent-dim)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'var(--accent)',
          marginTop: 2,
        }}>{index + 1}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Task */}
          <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.4 }}>
            {item.task}
          </p>

          {/* Meta row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, alignItems: 'center' }}>
            {item.owner && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
                <User size={12} /> {item.owner}
              </span>
            )}
            {item.deadline && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--warning)' }}>
                <Clock size={12} /> {item.deadline}
              </span>
            )}
            <span className={badgeClass}>{category}</span>
          </div>

          {/* Confidence bar */}
          <div style={{ marginTop: 10 }}>
            <ConfidenceBar value={item.confidence || 0} />
          </div>
        </div>

        {/* Expand toggle */}
        <button
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', paddingTop: 2 }}
          onClick={(e) => { e.stopPropagation(); setExpanded((e) => !e); }}
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--glass-border)' }}>
          {item.source_sentence && (
            <div style={{ marginBottom: 10 }}>
              <p className="section-title" style={{ marginBottom: 4 }}>Source</p>
              <p style={{
                fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic',
                background: 'rgba(255,255,255,0.03)', padding: '8px 12px', borderRadius: 8,
                borderLeft: '2px solid var(--accent)',
              }}>
                "{item.source_sentence}"
              </p>
              {item.source_line > 0 && (
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  Line {item.source_line}
                </p>
              )}
            </div>
          )}
          {item.context && (
            <div>
              <p className="section-title" style={{ marginBottom: 4 }}>Context from Documents</p>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.context}</p>
              {item.context_source && (
                <p style={{ fontSize: 11, color: 'var(--accent)', marginTop: 4 }}>
                  📄 {item.context_source}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ActionItems({ items = [] }) {
  if (!items.length) return (
    <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No action items extracted yet.</p>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((item, i) => (
        <ActionItemCard key={item.flag_id || item.item_id || i} item={item} index={i} />
      ))}
    </div>
  );
}
