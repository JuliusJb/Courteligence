'use client';

import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  pushToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

function variantStyles(variant: ToastVariant): string {
  if (variant === 'success') {
    return 'border-[color:rgba(17,209,154,0.35)] bg-[color:rgba(17,209,154,0.14)] text-[var(--success)]';
  }
  if (variant === 'error') {
    return 'border-[color:rgba(255,92,122,0.35)] bg-[color:rgba(255,92,122,0.14)] text-[var(--danger)]';
  }
  return 'border-[color:rgba(0,212,255,0.35)] bg-[color:rgba(0,212,255,0.14)] text-[var(--accent-cyan)]';
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = Math.random().toString(36).slice(2, 10);
    setToasts((current) => [...current, { id, message, variant }]);

    setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 2600);
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-lg border px-3 py-2 text-sm shadow-[0_10px_24px_rgba(0,0,0,0.35)] backdrop-blur-sm animate-[slideUp_180ms_ease-out] ${variantStyles(
              toast.variant
            )}`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
