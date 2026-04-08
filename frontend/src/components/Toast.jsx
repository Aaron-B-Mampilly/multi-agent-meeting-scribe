import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
  warn: AlertTriangle,
};
const COLORS = {
  success: 'var(--success)',
  error: 'var(--danger)',
  info: 'var(--info)',
  warn: 'var(--warning)',
};

let _addToast = null;

export function toast(message, type = 'info', duration = 4000) {
  if (_addToast) _addToast(message, type, duration);
}

export default function Toast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, exiting: false }]);
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 320);
    }, duration);
  }, []);

  _addToast = addToast;

  const dismiss = (id) => {
    setToasts(prev => prev.map(t => t.id === id ? { ...t, exiting: true } : t));
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 320);
  };

  return (
    <div className="toast-container">
      {toasts.map(({ id, message, type, exiting }) => {
        const Icon = ICONS[type] || Info;
        const color = COLORS[type] || COLORS.info;
        return (
          <div
            key={id}
            className={`toast toast-${type}${exiting ? ' toast-exit' : ''}`}
          >
            <Icon size={16} color={color} style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ fontSize: 13, color: 'var(--text-primary)', flex: 1, lineHeight: 1.5 }}>
              {message}
            </span>
            <button
              onClick={() => dismiss(id)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, flexShrink: 0, display: 'flex' }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
