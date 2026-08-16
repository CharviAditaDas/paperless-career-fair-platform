"use client";

import * as React from "react";
import { Check, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Toast = { id: number; message: string; tone: "success" | "error" | "info" };

const ToastCtx = React.createContext<(message: string, tone?: Toast["tone"]) => void>(() => {});

export function useToast() {
  return React.useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const push = React.useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[min(92vw,360px)] no-print"
        role="status"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "animate-toast flex items-start gap-2.5 rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-3.5 py-3 shadow-[var(--shadow-pop)]",
              t.tone === "success" && "border-[#c3e0d1]",
              t.tone === "error" && "border-[#eccbc7]",
              t.tone === "info" && "border-[var(--color-line-strong)]",
            )}
          >
            <span
              className={cn(
                "mt-[1px] shrink-0",
                t.tone === "success" && "text-[var(--color-positive)]",
                t.tone === "error" && "text-[var(--color-critical)]",
                t.tone === "info" && "text-[var(--color-info)]",
              )}
            >
              {t.tone === "success" ? (
                <Check size={16} />
              ) : t.tone === "error" ? (
                <AlertTriangle size={16} />
              ) : (
                <Info size={16} />
              )}
            </span>
            <p className="text-[13px] leading-snug flex-1">{t.message}</p>
            <button
              onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
              className="text-[var(--color-faint)] hover:text-[var(--color-ink)] shrink-0"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
