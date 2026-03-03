import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastData {
  id: string;
  message: string;
  type: ToastType;
}

let toastCallback: ((toast: ToastData) => void) | null = null;

export function showToast(message: string, type: ToastType = 'success') {
  const id = Date.now().toString();
  toastCallback?.({ id, message, type });
}

export function ToastContainer({ isDark }: { isDark: boolean }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  useEffect(() => {
    toastCallback = (toast) => {
      setToasts(prev => [...prev, toast]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toast.id));
      }, 3500);
    };
    return () => { toastCallback = null; };
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const icons = {
    success: <CheckCircle size={20} />,
    error: <XCircle size={20} />,
    warning: <AlertTriangle size={20} />,
    info: <Info size={20} />,
  };

  const colors = {
    success: 'text-ufo-accent',
    error: 'text-ufo-danger',
    warning: 'text-ufo-warning',
    info: 'text-ufo-info',
  };

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`pointer-events-auto animate-slide-in-right rounded-xl px-4 py-3 flex items-center gap-3 shadow-xl border ${
            isDark
              ? 'bg-ufo-dark-card border-ufo-dark-hover text-ufo-light'
              : 'bg-white border-gray-200 text-ufo-dark'
          }`}
        >
          <span className={colors[toast.type]}>{icons[toast.type]}</span>
          <span className="flex-1 text-sm font-medium">{toast.message}</span>
          <button
            onClick={() => removeToast(toast.id)}
            className="opacity-50 hover:opacity-100 transition-opacity"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
