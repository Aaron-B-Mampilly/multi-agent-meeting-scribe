import { useState } from 'react';
import { Copy, CheckCheck, Mail } from 'lucide-react';

export default function EmailDraft({ emailData }) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState('');

  const { subject, body: rawBody } = emailData || {};

  const displayBody = body || rawBody || '';

  const handleCopy = () => {
    const full = subject ? `Subject: ${subject}\n\n${displayBody}` : displayBody;
    navigator.clipboard.writeText(full).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!emailData) return (
    <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
      <Mail size={32} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Email draft will appear after pipeline completes.</p>
    </div>
  );

  return (
    <div className="glass-card" style={{ padding: '20px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mail size={16} color="var(--accent)" />
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Follow-up Email</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-ghost"
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => { setEditing(!editing); if (editing) setBody(''); }}
            id="btn-email-edit"
          >
            {editing ? 'Done' : 'Edit'}
          </button>
          <button
            className="btn btn-primary"
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={handleCopy}
            id="btn-email-copy"
          >
            {copied ? <CheckCheck size={13} /> : <Copy size={13} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Subject */}
      {subject && (
        <div style={{
          marginBottom: 12, padding: '10px 14px',
          background: 'rgba(167,139,250,0.06)', borderRadius: 8,
          border: '1px solid var(--glass-border-accent)',
        }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Subject</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>{subject}</span>
        </div>
      )}

      {/* Body */}
      {editing ? (
        <textarea
          className="textarea"
          value={body || rawBody}
          onChange={(e) => setBody(e.target.value)}
          style={{ minHeight: 320, fontSize: 13 }}
          id="email-body-textarea"
        />
      ) : (
        <div style={{
          whiteSpace: 'pre-wrap',
          fontSize: 13,
          color: 'var(--text-secondary)',
          lineHeight: 1.7,
          padding: '12px 0',
          fontFamily: 'var(--font-sans)',
        }}>
          {displayBody}
        </div>
      )}
    </div>
  );
}
