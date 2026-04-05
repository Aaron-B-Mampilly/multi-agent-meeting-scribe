import { useState, useRef } from 'react';
import { Upload, FileText, Shield, X, CheckCircle, Loader } from 'lucide-react';
import { uploadTranscript, uploadPolicy } from '../api/client';

export default function UploadPanel({ onTranscriptUploaded }) {
  const [transcriptFile, setTranscriptFile] = useState(null);
  const [policyFile, setPolicyFile] = useState(null);
  const [draggingTranscript, setDraggingTranscript] = useState(false);
  const [draggingPolicy, setDraggingPolicy] = useState(false);
  const [uploadingTranscript, setUploadingTranscript] = useState(false);
  const [uploadingPolicy, setUploadingPolicy] = useState(false);
  const [transcriptResult, setTranscriptResult] = useState(null);
  const [policyCategory, setPolicyCategory] = useState('compliance');
  const [error, setError] = useState('');

  const transcriptRef = useRef();
  const policyRef = useRef();

  const handleDrop = (e, type) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (type === 'transcript') {
      setTranscriptFile(file);
      setDraggingTranscript(false);
    } else {
      setPolicyFile(file);
      setDraggingPolicy(false);
    }
  };

  const handleUploadTranscript = async () => {
    if (!transcriptFile) return;
    setUploadingTranscript(true);
    setError('');
    try {
      const { data } = await uploadTranscript(transcriptFile);
      setTranscriptResult(data);
      if (onTranscriptUploaded) onTranscriptUploaded(data);
    } catch (err) {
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
      setPolicyFile(null);
    } catch (err) {
      setError(`Policy upload failed: ${err.response?.data?.detail || err.message}`);
    } finally {
      setUploadingPolicy(false);
    }
  };

  const DropZone = ({ type, file, setFile, dragging, setDragging, fileRef }) => (
    <div
      className={`glass-card ${dragging ? 'glass-card-accent' : ''}`}
      style={{
        padding: '28px',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.25s ease',
        border: dragging ? '1px solid var(--accent)' : '1px dashed var(--glass-border)',
        background: dragging ? 'rgba(167,139,250,0.06)' : 'var(--glass-bg)',
      }}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => handleDrop(e, type)}
      onClick={() => fileRef.current?.click()}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".txt,.pdf,.docx"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files[0];
          if (f) setFile(f);
        }}
      />
      {file ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <CheckCircle size={20} color="var(--success)" />
          <span style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 500 }}>{file.name}</span>
          <button
            onClick={(e) => { e.stopPropagation(); setFile(null); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <>
          {type === 'transcript' ? (
            <FileText size={32} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
          ) : (
            <Shield size={32} color="var(--warning)" style={{ margin: '0 auto 12px' }} />
          )}
          <p style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: 14 }}>
            {type === 'transcript' ? 'Drop meeting transcript here' : 'Drop policy document here'}
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
            Supports .txt, .pdf, .docx
          </p>
        </>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && (
        <div className="glass-card" style={{ padding: '12px 16px', borderColor: 'rgba(239,68,68,0.3)', background: 'var(--danger-dim)' }}>
          <span style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</span>
        </div>
      )}

      {/* Transcript Upload */}
      <div>
        <p className="section-title" style={{ marginBottom: 8 }}>Meeting Transcript</p>
        <DropZone
          type="transcript"
          file={transcriptFile}
          setFile={setTranscriptFile}
          dragging={draggingTranscript}
          setDragging={setDraggingTranscript}
          fileRef={transcriptRef}
        />
        {transcriptFile && !transcriptResult && (
          <button
            className="btn btn-primary"
            onClick={handleUploadTranscript}
            disabled={uploadingTranscript}
            style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
            id="btn-upload-transcript"
          >
            {uploadingTranscript ? <Loader size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploadingTranscript ? 'Indexing to ChromaDB…' : 'Upload & Index Transcript'}
          </button>
        )}
        {transcriptResult && (
          <div style={{ marginTop: 8, padding: '10px 14px', background: 'var(--success-dim)', borderRadius: 10, border: '1px solid rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle size={14} color="var(--success)" />
            <span style={{ fontSize: 12, color: 'var(--success)' }}>
              Indexed — {transcriptResult.word_count?.toLocaleString()} words, {transcriptResult.chunks_created} chunks. ID: <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{transcriptResult.file_id?.slice(0, 8)}…</code>
            </span>
          </div>
        )}
      </div>

      {/* Policy Upload */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <p className="section-title" style={{ marginBottom: 0 }}>Policy / Document (Optional)</p>
          <select
            value={policyCategory}
            onChange={(e) => setPolicyCategory(e.target.value)}
            style={{
              background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
              borderRadius: 8, color: 'var(--text-secondary)', fontSize: 12,
              padding: '4px 10px', cursor: 'pointer',
            }}
          >
            <option value="hr">HR</option>
            <option value="compliance">Compliance</option>
            <option value="sop">SOP</option>
            <option value="finance">Finance</option>
          </select>
        </div>
        <DropZone
          type="policy"
          file={policyFile}
          setFile={setPolicyFile}
          dragging={draggingPolicy}
          setDragging={setDraggingPolicy}
          fileRef={policyRef}
        />
        {policyFile && (
          <button
            className="btn btn-ghost"
            onClick={handleUploadPolicy}
            disabled={uploadingPolicy}
            style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
            id="btn-upload-policy"
          >
            {uploadingPolicy ? <Loader size={14} className="animate-spin" /> : <Shield size={14} />}
            {uploadingPolicy ? 'Indexing policy…' : 'Upload Policy'}
          </button>
        )}
      </div>
    </div>
  );
}
