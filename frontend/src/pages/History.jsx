import { useState, useEffect } from 'react';
import { Search, Calendar, ListTodo, Flag, Trash2, Loader } from 'lucide-react';
import { getHistory, searchHistory, deleteHistorySession } from '../api/client';

export default function History() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await getHistory();
        setSessions(data);
      } catch {
        setSessions([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim()) { setSearchResults(null); return; }
    setSearching(true);
    try {
      const { data } = await searchHistory(searchQuery);
      setSearchResults(data);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleDelete = async (sessionId) => {
    try {
      await deleteHistorySession(sessionId);
      setSessions((s) => s.filter((x) => x.session_id !== sessionId));
    } catch {}
  };

  const displayed = searchResults ?? sessions;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>Session History</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
          Browse and search past meeting analysis sessions.
        </p>
      </div>

      {/* Search */}
      <div style={{ display: 'flex', gap: 10, maxWidth: 480 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Search sessions and action items…"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); if (!e.target.value) setSearchResults(null); }}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            id="input-history-search"
          />
        </div>
        <button className="btn btn-primary" onClick={handleSearch} disabled={searching} id="btn-history-search">
          {searching ? <Loader size={13} className="animate-spin" /> : <Search size={13} />}
          Search
        </button>
      </div>

      {/* Sessions list */}
      {loading ? (
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
          <Loader size={24} color="var(--accent)" className="animate-spin" style={{ margin: '0 auto' }} />
        </div>
      ) : displayed.length === 0 ? (
        <div className="glass-card" style={{ padding: '60px', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {searchResults !== null ? 'No sessions match your search.' : 'No sessions yet. Run the pipeline from the Dashboard.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {displayed.map((s, i) => (
            <div
              key={s.session_id}
              className="glass-card animate-fade-in"
              style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}
              id={`history-session-${i}`}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 4 }}>
                  {s.session_name || 'Untitled Session'}
                </p>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  {s.date && (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={11} /> {new Date(s.date).toLocaleDateString()}
                    </span>
                  )}
                  <span style={{ fontSize: 12, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ListTodo size={11} /> {s.action_item_count ?? 0} items
                  </span>
                  {s.flag_count > 0 && (
                    <span style={{ fontSize: 12, color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Flag size={11} /> {s.flag_count} flags
                    </span>
                  )}
                  <span className={`badge badge-${s.status === 'completed' ? 'success' : s.status === 'failed' ? 'critical' : 'muted'}`}>
                    {s.status}
                  </span>
                </div>
                {s.matched_items?.length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    {s.matched_items.slice(0, 2).map((item, j) => (
                      <p key={j} style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        → {item.task}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <code style={{
                  fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                  background: 'rgba(255,255,255,0.04)', padding: '2px 6px', borderRadius: 4,
                }}>
                  {s.session_id?.slice(0, 8)}…
                </code>
                <button
                  className="btn btn-danger"
                  style={{ padding: '6px 10px' }}
                  onClick={() => handleDelete(s.session_id)}
                  id={`btn-delete-session-${i}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
