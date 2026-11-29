"use client";

import { useMemo, useState } from "react";
import { useOpsDb } from "@/lib/db/client";
import type { VisitStage } from "@/lib/db/types";

const STAGES: VisitStage[] = [
  "waiting_clinician",
  "with_clinician",
  "at_lab",
  "awaiting_results",
  "results_review",
  "pharmacy",
  "completed",
];

export default function JourneyPage() {
  const { store } = useOpsDb();
  const [visitId, setVisitId] = useState("");

  const visits = store?.visits || [];
  const selected =
    visits.find((v) => v.id === visitId) ||
    visits.find((v) => v.stage !== "completed");
  const queue = store?.queueSnapshots.find((q) => q.visitId === selected?.id);
  const events = useMemo(() => {
    if (!store || !selected) return [];
    return store.journeyEvents
      .filter((e) => e.visitId === selected.id)
      .slice()
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [store, selected]);

  if (!store) return <p className="text-[var(--muted)]">…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Line</h1>
      <select
        className="input"
        value={selected?.id || ""}
        onChange={(e) => setVisitId(e.target.value)}
      >
        <option value="">Visit</option>
        {visits.map((v) => (
          <option key={v.id} value={v.id}>
            {v.patientName} · {v.stage}
          </option>
        ))}
      </select>

      {selected && (
        <>
          <div className="panel p-4">
            <p className="font-semibold">{selected.patientName}</p>
            <p className="text-sm text-[var(--muted)]">
              {selected.stage}
              {queue
                ? ` · ${queue.aheadCount} ahead · ~${queue.etaMinutes}m`
                : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-1">
              {STAGES.map((s) => (
                <span
                  key={s}
                  className={`pill ${
                    s === selected.stage
                      ? "bg-[var(--mint)] text-[var(--teal-deep)]"
                      : "bg-[var(--paper-2)] text-[var(--muted)]"
                  }`}
                >
                  {s.replaceAll("_", " ")}
                </span>
              ))}
            </div>
          </div>
          <ul className="space-y-1 text-sm">
            {events.map((e) => (
              <li key={e.id} className="text-[var(--muted)]">
                {e.type}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
