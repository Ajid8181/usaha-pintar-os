"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface FeedbackContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
  };
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function useFeedback(): FeedbackContextValue {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    return {
      toast: {
        success: () => undefined,
        error: (msg) => {
          if (typeof window !== "undefined") console.error(msg);
        },
        info: () => undefined,
      },
      confirm: async (opts) =>
        typeof window !== "undefined" ? window.confirm(opts.title) : false,
    };
  }
  return ctx;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const nextIdRef = useRef(1);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setDialog(options);
    });
  }, []);

  const resolveDialog = useCallback((result: boolean) => {
    setDialog(null);
    const r = resolverRef.current;
    resolverRef.current = null;
    if (r) r(result);
  }, []);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      toast: {
        success: (msg) => pushToast("success", msg),
        error: (msg) => pushToast("error", msg),
        info: (msg) => pushToast("info", msg),
      },
      confirm,
    }),
    [pushToast, confirm]
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {/* Global Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 lg:bottom-5 print:hidden"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              role={t.kind === "error" ? "alert" : "status"}
              className={`animate-pop-in flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm shadow-xl backdrop-blur-xl ${
                t.kind === "success"
                  ? "border-emerald-300 bg-emerald-50/95 text-emerald-950"
                  : t.kind === "error"
                  ? "border-rose-300 bg-rose-50/95 text-rose-950"
                  : "border-slate-200 bg-white/95 text-slate-900"
              }`}
            >
              {t.kind === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : t.kind === "error" ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              )}
              <p className="min-w-0 flex-1 leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Tutup notifikasi"
                className="shrink-0 rounded-md p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Global Confirm Modal */}
      {dialog && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs print:hidden"
          onClick={() => resolveDialog(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={dialog.title}
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">{dialog.title}</h2>
              {dialog.description && (
                <p className="text-sm text-slate-600">{dialog.description}</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => resolveDialog(false)}>
                {dialog.cancelLabel ?? "Batal"}
              </Button>
              <Button
                type="button"
                variant={dialog.destructive ? "destructive" : "default"}
                onClick={() => resolveDialog(true)}
              >
                {dialog.confirmLabel ?? "Ya, Lanjutkan"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
