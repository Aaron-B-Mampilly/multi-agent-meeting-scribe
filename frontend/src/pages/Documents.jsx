import { useState, useEffect } from 'react';
import { FileText, Shield, BarChart3, Trash2, Upload, Loader } from 'lucide-react';
import { listDocuments, deleteDocument, uploadDocument } from '../api/client';

const DOC_TYPE_CONFIG = {
  transcript: { icon: FileText, color: 'var(--accent)' },
  'policy:hr': { icon: Shield, color: 'var(--success)' },
  'policy:compliance': { icon: Shield, color: 'var(--warning)' },
  'policy:sop': { icon: Shield, color: 'var(--info)' },
  'policy:finance': { icon: Shield, color: 'var(--danger)' },
  report: { icon: BarChart3, color: 'var(--text-secondary)' },
  wiki: { icon: FileText, color: 'var(--text-secondary)' },
};

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadDocs = async () => {
    try {
      const { data } = await listDocuments();
      setDocs(data);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDocs(); }, []);

  const handleDelete = async (fileId) => {
    try {
      await deleteDocument(fileId);
      setDocs((d) => d.filter((x) => x.file_id !== fileId));
    } catch {}
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await uploadDocument(file, 'report');
      await loadDocs();
    } catch {}
    setUploading(false);
    e.target.value = '';
  };

  const grouped = docs.reduce((acc, doc) => {
    const type = doc.doc_type?.startsWith('policy') ? 'Policies' :
                 doc.doc_type === 'transcript' ? 'Transcripts' : 'Documents';
    (acc[type] = acc[type] || []).push(doc);
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>Documents</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
            Manage uploaded transcripts, policies, and reference documents.
          </p>
        </div>
        <label className="btn btn-primary" style={{ cursor: 'pointer' }} id="btn-upload-doc">
          {uploading ? <Loader size={14} className="animate-spin" /> : <Upload size={14} />}
          {uploading ? 'Uploading…' : 'Upload Document'}
          <input type="file" accept=".txt,.pdf,.docx" onChange={handleUpload} style={{ display: 'none' }} />
        </label>
      </div>

      {loading ? (
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <Loader size={24} color="var(--accent)" className="animate-spin" style={{ margin: '0 auto' }} />
        </div>
      ) : docs.length === 0 ? (
        <div className="glass-card" style={{ padding: '60px', textAlign: 'center' }}>
          <FileText size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No documents uploaded yet.</p>
        </div>
      ) : (
        Object.entries(grouped).map(([group, groupDocs]) => (
          <div key={group}>
            <p className="section-title" style={{ marginBottom: 10 }}>{group}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {groupDocs.map((doc, i) => {
                const cfg = DOC_TYPE_CONFIG[doc.doc_type] || DOC_TYPE_CONFIG.report;
                const Icon = cfg.icon;
                return (
                  <div
                    key={doc.file_id}
                    className="glass-card animate-fade-in"
                    style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 14 }}
                    id={`doc-card-${i}`}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                      background: `${cfg.color}15`, border: `1px solid ${cfg.color}30`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon size={16} color={cfg.color} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {doc.filename}
                      </p>
                      <div style={{ display: 'flex', gap: 10, marginTop: 3 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {doc.chunk_count ?? '?'} chunks
                        </span>
                        <span className="badge badge-muted">{doc.doc_type}</span>
                        {doc.uploaded_at && (
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {new Date(doc.uploaded_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      className="btn btn-danger"
                      style={{ padding: '6px 10px', flexShrink: 0 }}
                      onClick={() => handleDelete(doc.file_id)}
                      id={`btn-delete-doc-${i}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
