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
import { seedData } from "./seed";
import type {
  BookingRequest,
  BookingStatus,
  CampReferral,
  CampStatus,
  Language,
  OpsData,
  Slot,
} from "./types";

const STORAGE_KEY = "gurunanak-ops-desk-v1";

type OpsContextValue = {
  lang: Language;
  setLang: (l: Language) => void;
  data: OpsData;
  resetDemo: () => void;
  updateBooking: (id: string, status: BookingStatus, slotId?: string) => void;
  addBooking: (b: Omit<BookingRequest, "id" | "createdAt" | "updatedAt" | "status">) => void;
  updateReferral: (id: string, status: CampStatus, outcome?: string) => void;
  addReferral: (
    r: Omit<CampReferral, "id" | "createdAt" | "updatedAt" | "status">
  ) => void;
  freeSlots: (clinic?: string) => Slot[];
};

const OpsContext = createContext<OpsContextValue | null>(null);

function load(): OpsData {
  if (typeof window === "undefined") return seedData;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(seedData);
    return JSON.parse(raw) as OpsData;
  } catch {
    return structuredClone(seedData);
  }
}

export function OpsProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>("en");
  const [data, setData] = useState<OpsData>(seedData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setData(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data, ready]);

  const updateBooking = useCallback(
    (id: string, status: BookingStatus, slotId?: string) => {
      setData((prev) => {
        const now = new Date().toISOString();
        const bookings = prev.bookings.map((b) =>
          b.id === id
            ? { ...b, status, slotId: slotId ?? b.slotId, updatedAt: now }
            : b
        );
        let slots = prev.slots;
        if (slotId && status === "confirmed") {
          slots = prev.slots.map((s) =>
            s.id === slotId ? { ...s, taken: true } : s
          );
        }
        return { ...prev, bookings, slots };
      });
    },
    []
  );

  const addBooking = useCallback(
    (b: Omit<BookingRequest, "id" | "createdAt" | "updatedAt" | "status">) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        bookings: [
          {
            ...b,
            id: `bk-${Date.now()}`,
            status: "new",
            createdAt: now,
            updatedAt: now,
          },
          ...prev.bookings,
        ],
      }));
    },
    []
  );

  const updateReferral = useCallback(
    (id: string, status: CampStatus, outcome?: string) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                lastOutcome: outcome ?? r.lastOutcome,
                updatedAt: now,
                appointmentAt:
                  status === "booked"
                    ? r.appointmentAt ??
                      new Date(Date.now() + 2 * 86400000).toISOString()
                    : r.appointmentAt,
              }
            : r
        ),
      }));
    },
    []
  );

  const addReferral = useCallback(
    (r: Omit<CampReferral, "id" | "createdAt" | "updatedAt" | "status">) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        referrals: [
          {
            ...r,
            id: `ref-${Date.now()}`,
            status: "referred",
            createdAt: now,
            updatedAt: now,
          },
          ...prev.referrals,
        ],
      }));
    },
    []
  );

  const freeSlots = useCallback(
    (clinic?: string) =>
      data.slots.filter((s) => !s.taken && (!clinic || s.clinic === clinic)),
    [data.slots]
  );

  const resetDemo = useCallback(() => {
    const fresh = structuredClone(seedData);
    setData(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  }, []);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      data,
      resetDemo,
      updateBooking,
      addBooking,
      updateReferral,
      addReferral,
      freeSlots,
    }),
    [
      lang,
      data,
      resetDemo,
      updateBooking,
      addBooking,
      updateReferral,
      addReferral,
      freeSlots,
    ]
  );

  return <OpsContext.Provider value={value}>{children}</OpsContext.Provider>;
}

export function useOps() {
  const ctx = useContext(OpsContext);
  if (!ctx) throw new Error("useOps must be used within OpsProvider");
  return ctx;
}
