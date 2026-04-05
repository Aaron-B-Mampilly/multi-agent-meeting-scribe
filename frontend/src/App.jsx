import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, History, FolderOpen, Activity, Cpu } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import HistoryPage from './pages/History';
import Documents from './pages/Documents';
import { getHealth } from './api/client';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/history', icon: History, label: 'History' },
  { to: '/documents', icon: FolderOpen, label: 'Documents' },
];

function Sidebar({ health }) {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div style={{ padding: '0 20px 20px', borderBottom: '1px solid var(--glass-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8, flexShrink: 0,
            background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Cpu size={16} color="white" />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>Meeting</p>
            <p style={{ fontSize: 11, color: 'var(--accent)', lineHeight: 1.2 }}>Scribe AI</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            id={`nav-${label.toLowerCase()}`}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8, textDecoration: 'none',
              fontSize: 13, fontWeight: 500,
              background: isActive ? 'rgba(167,139,250,0.12)' : 'transparent',
              color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              transition: 'all 0.2s',
              border: isActive ? '1px solid rgba(167,139,250,0.2)' : '1px solid transparent',
            })}
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Health indicator */}
      <div style={{ padding: '16px 16px', borderTop: '1px solid var(--glass-border)' }}>
        <div style={{ padding: '10px 12px', background: 'var(--glass-bg)', borderRadius: 8, border: '1px solid var(--glass-border)' }}>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            System Status
          </p>
          {[
            { label: 'Ollama', val: health?.ollama },
            { label: 'ChromaDB', val: health?.chromadb },
          ].map(({ label, val }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}</span>
              <span style={{
                fontSize: 10, fontWeight: 600,
                color: val === 'connected' ? 'var(--success)' : val === undefined ? 'var(--text-muted)' : 'var(--danger)',
              }}>
                {val === 'connected' ? '● Connected' : val === undefined ? '● Checking…' : '● Offline'}
              </span>
            </div>
          ))}
          {health?.model && (
            <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
              {health.model}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}

export default function App() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    const check = async () => {
      try {
        const { data } = await getHealth();
        setHealth(data);
      } catch {
        setHealth({ ollama: 'offline', chromadb: 'offline' });
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar health={health} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/documents" element={<Documents />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
