"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Language, OpsStore } from "./types";

type OpsDbContextValue = {
  lang: Language;
  setLang: (l: Language) => void;
  store: OpsStore | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  resetDemo: () => Promise<void>;
};

const OpsDbContext = createContext<OpsDbContextValue | null>(null);

export function OpsDbProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>("en");
  const [store, setStore] = useState<OpsStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/db", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load DB");
      const data = (await res.json()) as OpsStore;
      setStore(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  const resetDemo = useCallback(async () => {
    setLoading(true);
    await fetch("/api/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 8000);
    return () => clearInterval(id);
  }, [refresh]);

  const value = useMemo(
    () => ({ lang, setLang, store, loading, error, refresh, resetDemo }),
    [lang, store, loading, error, refresh, resetDemo]
  );

  return (
    <OpsDbContext.Provider value={value}>{children}</OpsDbContext.Provider>
  );
}

export function useOpsDb() {
  const ctx = useContext(OpsDbContext);
  if (!ctx) throw new Error("useOpsDb must be used within OpsDbProvider");
  return ctx;
}
