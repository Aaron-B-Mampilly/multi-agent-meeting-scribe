import React from 'react';
import { User, Activity } from 'lucide-react';

function SentimentBar({ label, value, type }) {
  const pct = Math.min(Math.max((value / 10) * 100, 0), 100);
  
  let colorStart, colorEnd, bgClass;
  if (type === 'tension') {
    colorStart = '#f43f5e';
    colorEnd = '#be123c';
    bgClass = 'rgba(244, 63, 94, 0.15)';
  } else {
    colorStart = '#10b981';
    colorEnd = '#047857';
    bgClass = 'rgba(16, 185, 129, 0.15)';
  }

  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {label}
        </span>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
          {value}/10
        </span>
      </div>
      <div style={{ 
        height: 8, 
        borderRadius: 4, 
        background: bgClass,
        overflow: 'hidden'
      }}>
        <div className="animate-slide-in-left" style={{
          height: '100%',
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${colorStart}, ${colorEnd})`,
          borderRadius: 4,
          transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
        }} />
      </div>
    </div>
  );
}

function SpeakerCard({ data }) {
  return (
    <div className="glass-card animate-fade-in stagger-item" style={{ padding: '20px 24px', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div style={{ 
          width: 36, height: 36, borderRadius: '50%', 
          background: 'var(--accent-dim)', border: '1px solid rgba(167,139,250,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center' 
        }}>
          <User size={18} color="var(--accent)" />
        </div>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.3px' }}>
            {data.speaker}
          </h3>
        </div>
      </div>
      
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20, fontStyle: 'italic', borderLeft: '2px solid var(--accent-dim)', paddingLeft: 12 }}>
        "{data.summary}"
      </p>

      <div style={{ display: 'flex', gap: 24, padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
        <SentimentBar label="Tension" value={data.tension} type="tension" />
        <SentimentBar label="Excitement" value={data.excitement} type="excitement" />
      </div>
    </div>
  );
}

export default function SentimentPanel({ sentiments = [] }) {
  if (!sentiments || sentiments.length === 0) {
    return (
      <div className="glass-card animate-fade-in" style={{ padding: '50px 40px', textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>🎭</div>
        <p style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 16, marginBottom: 6 }}>No Sentiment Data</p>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>There isn't enough dialogue to extract speaker sentiments for this transcript.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ padding: 6, background: 'var(--accent-dim)', borderRadius: 8 }}>
          <Activity size={16} color="var(--accent)" />
        </div>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
          Meeting Vibe & Interaction Stats
        </p>
      </div>
      {sentiments.map((s, i) => (
        <SpeakerCard key={i} data={s} />
      ))}
    </div>
  );
}
