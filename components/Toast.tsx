import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
}

interface ToastContextValue {
  toast: {
    success: (message: string, title?: string) => void;
    error: (message: string, title?: string) => void;
    info: (message: string, title?: string) => void;
    warning: (message: string, title?: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const ICONS: Record<ToastType, React.ElementType> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

const STYLES: Record<ToastType, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
};

const ICON_COLOR: Record<ToastType, string> = {
  success: 'text-emerald-600',
  error: 'text-rose-600',
  info: 'text-blue-600',
  warning: 'text-amber-600',
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type: ToastType, message: string, title?: string) => {
      const id = Math.random().toString(36).slice(2, 10);
      setToasts((prev) => [...prev, { id, type, message, title }]);
      window.setTimeout(() => remove(id), 4500);
    },
    [remove],
  );

  const toast = {
    success: (m: string, t?: string) => push('success', m, t),
    error: (m: string, t?: string) => push('error', m, t),
    info: (m: string, t?: string) => push('info', m, t),
    warning: (m: string, t?: string) => push('warning', m, t),
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-6 right-6 z-[200] space-y-3 w-[22rem] max-w-[calc(100vw-3rem)] pointer-events-none">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <ToastView key={t.id} toast={t} Icon={Icon} onClose={() => remove(t.id)} />
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

const ToastView: React.FC<{ toast: ToastItem; Icon: React.ElementType; onClose: () => void }> = ({
  toast,
  Icon,
  onClose,
}) => (
  <div
    className={`pointer-events-auto flex items-start gap-4 p-5 rounded-[2rem] border shadow-2xl animate-fade-in ${STYLES[toast.type]}`}
  >
    <Icon className={`h-6 w-6 flex-shrink-0 mt-0.5 ${ICON_COLOR[toast.type]}`} />
    <div className="flex-1 min-w-0">
      {toast.title && <p className="font-black text-sm uppercase tracking-widest mb-1">{toast.title}</p>}
      <p className="text-sm font-medium leading-snug break-words">{toast.message}</p>
    </div>
    <button onClick={onClose} className="opacity-50 hover:opacity-100 transition-opacity flex-shrink-0">
      <X className="h-4 w-4" />
    </button>
  </div>
);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Fallback no-op so pages rendered outside the provider don't crash.
    const noop = () => {};
    return { toast: { success: noop, error: noop, info: noop, warning: noop } };
  }
  return ctx;
};
