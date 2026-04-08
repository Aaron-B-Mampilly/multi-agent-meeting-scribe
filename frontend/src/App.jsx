import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, History, FolderOpen, Cpu, Radio, Server } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import HistoryPage from './pages/History';
import Documents from './pages/Documents';
import Toast from './components/Toast';
import { getHealth } from './api/client';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/history', icon: History, label: 'History', end: false },
  { to: '/documents', icon: FolderOpen, label: 'Documents', end: false },
];

function StatusRow({ label, val }) {
  const isConnected = val === 'connected';
  const isPending = val === undefined;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Server size={11} color="var(--text-muted)" />
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span className={`status-dot ${isPending ? 'pending' : isConnected ? 'online' : 'offline'}`} />
        <span style={{
          fontSize: 11, fontWeight: 600,
          color: isConnected ? 'var(--success)' : isPending ? 'var(--text-muted)' : 'var(--danger)',
        }}>
          {isPending ? 'Checking' : isConnected ? 'Live' : 'Offline'}
        </span>
      </div>
    </div>
  );
}

function Sidebar({ health }) {
  return (
    <aside className="sidebar">
      {/* Brand */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--glass-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 12, flexShrink: 0,
            background: 'linear-gradient(135deg, #7c3aed, #a78bfa, #818cf8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 20px rgba(167,139,250,0.35)',
            animation: 'pulse-glow 3s ease-in-out infinite',
          }}>
            <Cpu size={18} color="white" />
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
              Meeting<span className="gradient-text">Scribe</span>
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
              <Radio size={9} color="var(--success)" />
              <p style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: '0.03em' }}>6-AGENT AI SYSTEM</p>
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <p className="section-title" style={{ padding: '0 6px', marginBottom: 10 }}>Navigation</p>
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            id={`nav-${label.toLowerCase()}`}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={15} style={{ flexShrink: 0 }} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* System status */}
      <div style={{ padding: '14px 16px', borderTop: '1px solid var(--glass-border)' }}>
        <p className="section-title" style={{ marginBottom: 10 }}>System Status</p>
        <div style={{
          padding: '12px 14px',
          background: 'rgba(255,255,255,0.02)',
          borderRadius: 12,
          border: '1px solid var(--glass-border)',
        }}>
          <StatusRow label="Ollama" val={health?.ollama} />
          <StatusRow label="ChromaDB" val={health?.chromadb} />
          {health?.model && (
            <div style={{
              marginTop: 8, paddingTop: 8,
              borderTop: '1px solid var(--glass-border)',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <Cpu size={10} color="var(--text-muted)" />
              <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {health.model}
              </p>
            </div>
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
      <Toast />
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
