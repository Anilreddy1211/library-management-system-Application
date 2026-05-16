import { createContext, useContext, useState, useCallback, useRef } from 'react';
import './Toast.css';

const ToastContext = createContext(null);

let idCounter = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.map(t => t.id === id ? { ...t, leaving: true } : t));
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 300);
    clearTimeout(timers.current[id]);
  }, []);

  const toast = useCallback((type, message, duration = 4000) => {
    const id = ++idCounter;
    setToasts(prev => [...prev, { id, type, message, leaving: false }]);
    if (duration > 0) {
      timers.current[id] = setTimeout(() => dismiss(id), duration);
    }
    return id;
  }, [dismiss]);

  const success = useCallback((msg, dur) => toast('success', msg, dur), [toast]);
  const error   = useCallback((msg, dur) => toast('error',   msg, dur), [toast]);
  const warning = useCallback((msg, dur) => toast('warning', msg, dur), [toast]);
  const info    = useCallback((msg, dur) => toast('info',    msg, dur), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info }}>
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`toast toast-${t.type} ${t.leaving ? 'toast-leave' : 'toast-enter'}`}
            role="alert"
          >
            <span className="toast-icon">
              {{ success: '✅', error: '⚠️', warning: '⚡', info: 'ℹ️' }[t.type]}
            </span>
            <span className="toast-message">{t.message}</span>
            <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">✕</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
