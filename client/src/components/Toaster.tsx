import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

type Toast = { id: number; title?: string; description?: string; ttl?: number };
type ToastCtx = { push: (t: Omit<Toast, "id">) => void };

const Ctx = createContext<ToastCtx | null>(null);

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("ToastProvider missing");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    setItems((prev) => [...prev, { id: Date.now() + Math.random(), ...t }]);
  }, []);

  useEffect(() => {
    const timers = items.map((it) => {
      const ttl = it.ttl ?? 4500;
      return setTimeout(() => setItems((p) => p.filter((x) => x.id !== it.id)), ttl);
    });
    return () => { timers.forEach(clearTimeout); };
  }, [items]);

  return (
    <Ctx.Provider value={{ push }}>
      {children}
      <div className="fixed right-4 top-4 z-50 flex flex-col gap-2">
        {items.map((t) => (
          <div key={t.id} className="pointer-events-auto w-80 rounded-2xl bg-white shadow-lg ring-1 ring-slate-900/10 p-3">
            {t.title && <div className="font-semibold mb-1">{t.title}</div>}
            {t.description && <div className="text-sm text-slate-700">{t.description}</div>}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
