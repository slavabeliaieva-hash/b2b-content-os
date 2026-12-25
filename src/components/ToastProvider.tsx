import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ToastContext, type ToastOptions } from '../state/context';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const show = useCallback((t: ToastOptions) => setToast({ ...t, id: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.action ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-3 bottom-4 z-50 flex justify-center">
        {toast && (
          <div className="pointer-events-auto flex max-w-md items-center gap-4 rounded-md bg-ink px-4 py-3 text-sm text-canvas shadow-lg">
            <span>{toast.message}</span>
            {toast.action && (
              <button type="button" className="min-h-6 shrink-0 font-semibold underline underline-offset-4" onClick={() => { toast.action?.run(); setToast(null); }}>
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
