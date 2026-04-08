import { useState, useRef } from 'react';
import { Upload, FileText, Shield, X, CheckCircle, Loader, File, AlertCircle } from 'lucide-react';
import { uploadTranscript, uploadPolicy } from '../api/client';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileCard({ file, onRemove }) {
  const ext = file.name.split('.').pop().toUpperCase();
  const extColors = { PDF: '#ef4444', DOCX: '#3b82f6', DOC: '#3b82f6', TXT: '#10b981' };
  const color = extColors[ext] || '#a78bfa';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 14px',
      background: 'rgba(255,255,255,0.03)',
      borderRadius: 12, border: '1px solid var(--glass-border)',
      animation: 'pop-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both',
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
        background: `${color}18`, border: `1px solid ${color}30`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 2,
      }}>
        <File size={16} color={color} />
        <span style={{ fontSize: 8, fontWeight: 700, color, letterSpacing: '0.03em' }}>{ext}</span>
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {file.name}
        </p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{formatBytes(file.size)}</p>
      </div>
      <button
        onClick={onRemove}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, borderRadius: 6, display: 'flex', flexShrink: 0, transition: 'color 0.15s, background 0.15s' }}
        onMouseEnter={e => { e.currentTarget.style.color = 'var(--danger)'; e.currentTarget.style.background = 'var(--danger-dim)'; }}
        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.background = 'none'; }}
      >
        <X size={14} />
      </button>
    </div>
  );
}

function UploadProgress({ pct, label }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{pct}%</span>
      </div>
      <div className="confidence-bar-track">
        <div className="confidence-bar-fill" style={{
          width: `${pct}%`,
          background: 'linear-gradient(90deg, #7c3aed, var(--accent))',
        }} />
      </div>
    </div>
  );
}

function DropZone({ type, file, setFile, dragging, setDragging, fileRef }) {
  const isTranscript = type === 'transcript';
  const Icon = isTranscript ? FileText : Shield;
  const accentColor = isTranscript ? 'var(--accent)' : 'var(--warning)';

  return (
    <div
      style={{
        padding: '28px 20px',
        textAlign: 'center',
        cursor: file ? 'default' : 'pointer',
        border: dragging
          ? `2px dashed var(--accent)`
          : `1px dashed ${file ? 'transparent' : 'rgba(255,255,255,0.1)'}`,
        borderRadius: 14,
        background: dragging
          ? 'rgba(167,139,250,0.06)'
          : file ? 'transparent' : 'rgba(255,255,255,0.015)',
        transition: 'all 0.25s ease',
      }}
      onDragOver={(e) => { e.preventDefault(); if (!file) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer.files[0];
        if (f) setFile(f);
        setDragging(false);
      }}
      onClick={() => !file && fileRef.current?.click()}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".txt,.pdf,.docx"
        style={{ display: 'none' }}
        onChange={(e) => { const f = e.target.files[0]; if (f) setFile(f); }}
      />
      {!file ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 16,
            background: isTranscript ? 'var(--accent-dim)' : 'rgba(245,158,11,0.1)',
            border: `1px solid ${isTranscript ? 'rgba(167,139,250,0.2)' : 'rgba(245,158,11,0.2)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.1) translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 20px ${isTranscript ? 'rgba(167,139,250,0.25)' : 'rgba(245,158,11,0.2)'}`; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = 'none'; }}
          >
            <Icon size={24} color={accentColor} />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
              {isTranscript ? 'Drop meeting transcript' : 'Drop policy document'}
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
              Click or drag & drop · .txt, .pdf, .docx
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function UploadPanel({ onTranscriptUploaded }) {
  const [transcriptFile, setTranscriptFile] = useState(null);
  const [policyFile, setPolicyFile] = useState(null);
  const [draggingTranscript, setDraggingTranscript] = useState(false);
  const [draggingPolicy, setDraggingPolicy] = useState(false);
  const [uploadingTranscript, setUploadingTranscript] = useState(false);
  const [uploadingPolicy, setUploadingPolicy] = useState(false);
  const [transcriptProgress, setTranscriptProgress] = useState(0);
  const [transcriptResult, setTranscriptResult] = useState(null);
  const [policyResult, setPolicyResult] = useState(null);
  const [policyCategory, setPolicyCategory] = useState('compliance');
  const [error, setError] = useState('');

  const transcriptRef = useRef();
  const policyRef = useRef();

  const handleUploadTranscript = async () => {
    if (!transcriptFile) return;
    setUploadingTranscript(true);
    setTranscriptProgress(0);
    setError('');
    // Fake progress while uploading
    const prog = setInterval(() => setTranscriptProgress(p => Math.min(p + 12, 90)), 200);
    try {
      const { data } = await uploadTranscript(transcriptFile);
      clearInterval(prog);
      setTranscriptProgress(100);
      setTranscriptResult(data);
      if (onTranscriptUploaded) onTranscriptUploaded(data);
    } catch (err) {
      clearInterval(prog);
      setTranscriptProgress(0);
      setError(`Upload failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setUploadingTranscript(false);
    }
  };

  const handleUploadPolicy = async () => {
    if (!policyFile) return;
    setUploadingPolicy(true);
    setError('');
    try {
      await uploadPolicy(policyFile, policyCategory);
      setPolicyResult({ filename: policyFile.name });
      setPolicyFile(null);
    } catch (err) {
      setError(`Policy upload failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setUploadingPolicy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && (
        <div style={{
          padding: '10px 14px',
          background: 'var(--danger-dim)', borderRadius: 10,
          border: '1px solid rgba(239,68,68,0.25)',
          display: 'flex', alignItems: 'center', gap: 8,
          animation: 'fade-in 0.3s ease both',
        }}>
          <AlertCircle size={14} color="var(--danger)" style={{ flexShrink: 0 }} />
          <span style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</span>
        </div>
      )}

      {/* Transcript */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p className="section-title" style={{ marginBottom: 0 }}>Meeting Transcript</p>

        {transcriptResult ? (
          <div style={{
            padding: '14px 16px',
            background: 'var(--success-dim)', borderRadius: 12,
            border: '1px solid rgba(16,185,129,0.25)',
            animation: 'pop-in 0.4s cubic-bezier(0.34,1.56,0.64,1) both',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <CheckCircle size={16} color="var(--success)" />
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--success)' }}>Indexed Successfully</span>
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              <div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Words</p>
                <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{transcriptResult.word_count?.toLocaleString()}</p>
              </div>
              <div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Chunks</p>
                <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{transcriptResult.chunks_created}</p>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>File ID</p>
                <p style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>{transcriptResult.file_id?.slice(0, 12)}…</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <DropZone
              type="transcript"
              file={transcriptFile}
              setFile={setTranscriptFile}
              dragging={draggingTranscript}
              setDragging={setDraggingTranscript}
              fileRef={transcriptRef}
            />
            {transcriptFile && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <FileCard file={transcriptFile} onRemove={() => setTranscriptFile(null)} />
                {uploadingTranscript && <UploadProgress pct={transcriptProgress} label="Indexing to ChromaDB…" />}
                <button
                  className="btn btn-primary"
                  onClick={handleUploadTranscript}
                  disabled={uploadingTranscript}
                  style={{ justifyContent: 'center' }}
                  id="btn-upload-transcript"
                >
                  {uploadingTranscript
                    ? <><Loader size={14} className="animate-spin" /> Indexing…</>
                    : <><Upload size={14} /> Upload & Index Transcript</>}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="divider" />

      {/* Policy */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p className="section-title" style={{ marginBottom: 0 }}>Policy Document <span style={{ textTransform: 'none', color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span></p>
          <select
            value={policyCategory}
            onChange={(e) => setPolicyCategory(e.target.value)}
            style={{
              background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)',
              borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12,
              padding: '5px 10px', cursor: 'pointer', outline: 'none',
              transition: 'border-color 0.15s',
            }}
          >
            <option value="hr">HR</option>
            <option value="compliance">Compliance</option>
            <option value="sop">SOP</option>
            <option value="finance">Finance</option>
          </select>
        </div>

        {policyResult ? (
          <div style={{
            padding: '10px 14px',
            background: 'var(--success-dim)', borderRadius: 10,
            border: '1px solid rgba(16,185,129,0.2)',
            display: 'flex', alignItems: 'center', gap: 8,
            animation: 'pop-in 0.4s ease both',
          }}>
            <CheckCircle size={14} color="var(--success)" />
            <span style={{ fontSize: 12, color: 'var(--success)' }}>{policyResult.filename} indexed as <strong>{policyCategory}</strong></span>
          </div>
        ) : (
          <>
            <DropZone
              type="policy"
              file={policyFile}
              setFile={setPolicyFile}
              dragging={draggingPolicy}
              setDragging={setDraggingPolicy}
              fileRef={policyRef}
            />
            {policyFile && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <FileCard file={policyFile} onRemove={() => setPolicyFile(null)} />
                <button
                  className="btn btn-ghost"
                  onClick={handleUploadPolicy}
                  disabled={uploadingPolicy}
                  style={{ justifyContent: 'center' }}
                  id="btn-upload-policy"
                >
                  {uploadingPolicy
                    ? <><Loader size={14} className="animate-spin" /> Indexing Policy…</>
                    : <><Shield size={14} /> Upload Policy</>}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
