"use client";

import { useMemo, useState } from "react";
import { FlagBadge, StatusPill } from "@/components/Badges";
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
    visits.find((v) => v.id === visitId) || visits.find((v) => v.stage !== "completed");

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

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Patient journey</h1>
        <p className="mt-1 text-[var(--muted)]">
          Read-only view. Stage and queue update only when hospital events fire
          (see Hospital work).
        </p>
      </section>

      <label className="panel block p-4 text-sm">
        <span className="mb-1 block font-medium">Visit</span>
        <select
          className="input"
          value={selected?.id || ""}
          onChange={(e) => setVisitId(e.target.value)}
        >
          <option value="">Select visit</option>
          {visits.map((v) => (
            <option key={v.id} value={v.id}>
              {v.patientName} · {v.stage}
            </option>
          ))}
        </select>
      </label>

      {!selected && (
        <p className="text-[var(--muted)]">
          No visits yet. Check a patient in on Hospital work.
        </p>
      )}

      {selected && (
        <>
          <section className="panel p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm uppercase tracking-wide text-[var(--muted)]">
                  Now
                </p>
                <h2 className="text-2xl">{selected.patientName}</h2>
                <p className="text-[var(--muted)]">Stage: {selected.stage}</p>
              </div>
              {queue && (
                <div className="text-right">
                  <StatusPill tone="info">
                    {queue.aheadCount} ahead in line
                  </StatusPill>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    ~{queue.etaMinutes} min ETA
                  </p>
                  {selected.resultReady && (
                    <div className="mt-2">
                      <FlagBadge flag="on_track" label="Result ready" />
                    </div>
                  )}
                </div>
              )}
            </div>

            <ol className="mt-6 grid gap-2 md:grid-cols-4 lg:grid-cols-7">
              {STAGES.map((stage) => {
                const idx = STAGES.indexOf(selected.stage);
                const here = STAGES.indexOf(stage);
                const done = here <= idx;
                const current = stage === selected.stage;
                return (
                  <li
                    key={stage}
                    className={`rounded-xl border px-3 py-3 text-sm ${
                      current
                        ? "border-[var(--teal)] bg-[#f2faf8]"
                        : done
                          ? "border-[var(--mint)]"
                          : "border-[var(--line)] opacity-50"
                    }`}
                  >
                    <p className="text-xs text-[var(--muted)]">Step</p>
                    <p className="font-semibold capitalize">
                      {stage.replaceAll("_", " ")}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="panel p-5">
            <h2 className="mb-3 text-xl">What moved this line</h2>
            <ul className="space-y-2">
              {events.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2"
                >
                  <StatusPill tone="info">{e.type}</StatusPill>
                  <span className="text-sm text-[var(--muted)]">
                    {new Date(e.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
              {events.length === 0 && (
                <p className="text-sm text-[var(--muted)]">No events yet.</p>
              )}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
