"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

type Toast = { id: number; type: "success" | "error" | "info"; message: string };
type ConfirmState = { message: string; title?: string; danger?: boolean; resolve: (v: boolean) => void } | null;

const Ctx = createContext<{
  toast: (type: Toast["type"], message: string) => void;
  confirm: (message: string, opts?: { title?: string; danger?: boolean }) => Promise<boolean>;
} | null>(null);

export function useUI() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useUI fora do UIProvider");
  return c;
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmState, setConfirm] = useState<ConfirmState>(null);

  const toast = useCallback((type: Toast["type"], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const confirm = useCallback(
    (message: string, opts?: { title?: string; danger?: boolean }) => new Promise<boolean>((resolve) => setConfirm({ message, ...opts, resolve })),
    [],
  );

  const close = (v: boolean) => {
    confirmState?.resolve(v);
    setConfirm(null);
  };

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="glass pointer-events-auto flex animate-fade-up items-start gap-3 rounded-xl p-3.5 shadow-2xl">
            {t.type === "success" ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" /> : t.type === "error" ? <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-400" /> : <Info className="mt-0.5 size-5 shrink-0 text-royal-400" />}
            <p className="flex-1 text-sm text-white/90">{t.message}</p>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-white/40 hover:text-white" aria-label="Fechar">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
      {confirmState && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="card w-full max-w-md animate-fade-up p-6">
            <h3 className="font-display text-lg font-bold text-white">{confirmState.title ?? "Tem certeza?"}</h3>
            <p className="mt-2 text-sm text-white/70">{confirmState.message}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => close(false)}>Cancelar</button>
              <button className={confirmState.danger ? "btn-danger" : "btn-primary"} onClick={() => close(true)} autoFocus>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
