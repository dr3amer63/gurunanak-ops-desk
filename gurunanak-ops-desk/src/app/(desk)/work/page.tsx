"use client";

import { useState } from "react";
import { StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import type { HospitalEventType } from "@/lib/db/types";

const WORK_ACTIONS: {
  type: HospitalEventType;
  label: string;
  hint: string;
}[] = [
  {
    type: "consult.started",
    label: "Start consult",
    hint: "Clinician opens the encounter",
  },
  {
    type: "lab.ordered",
    label: "Order lab",
    hint: "Clinician orders labs",
  },
  {
    type: "specimen.collected",
    label: "Collect specimen",
    hint: "Lab takes the sample",
  },
  {
    type: "lab.result_posted",
    label: "Post lab result",
    hint: "Lab posts result (~ready)",
  },
  {
    type: "results.review_started",
    label: "Start results review",
    hint: "Doctor reviews results with patient",
  },
  {
    type: "rx.prescribed",
    label: "Prescribe",
    hint: "Doctor issues prescription",
  },
  {
    type: "rx.dispensed",
    label: "Dispense Rx",
    hint: "Pharmacy dispenses medication",
  },
];

export default function WorkPage() {
  const { store, refresh } = useOpsDb();
  const [patientId, setPatientId] = useState("");
  const [visitId, setVisitId] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  const activeVisits = store.visits.filter((v) => v.stage !== "completed");

  async function checkIn() {
    if (!patientId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check_in", patientId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check-in failed");
      setVisitId(data.visit.id);
      setNote(
        `Checked in → ${data.visit.stage} · ${data.queue?.aheadCount ?? 0} ahead · ETA ${data.queue?.etaMinutes ?? "?"} min`
      );
      await refresh();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function fire(type: HospitalEventType) {
    if (!visitId) {
      setNote("Select or create a visit first");
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {};
      if (type === "lab.ordered") payload.testName = "Fasting Blood Sugar";
      if (type === "lab.result_posted") payload.value = "6.2 mmol/L";
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitId, type, payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Event failed");
      setNote(
        `Event ${type} → stage ${data.visit?.stage} · ahead ${data.queue?.aheadCount ?? 0} · ETA ${data.queue?.etaMinutes ?? "?"}m`
      );
      await refresh();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Hospital work</h1>
        <p className="mt-1 text-[var(--muted)]">
          Real domain actions emit hospital events. Journey status changes only
          from these events — there is no “next stage” button.
        </p>
      </section>

      <div className="panel grid gap-3 p-5 md:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">1. Reception check-in</span>
          <select
            className="input"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
          >
            <option value="">Select patient</option>
            {store.patients.slice(0, 50).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary mt-2"
            disabled={busy || !patientId}
            onClick={() => void checkIn()}
          >
            Check in patient
          </button>
        </label>

        <label className="block text-sm">
          <span className="mb-1 block font-medium">Active visit</span>
          <select
            className="input"
            value={visitId}
            onChange={(e) => setVisitId(e.target.value)}
          >
            <option value="">Select visit</option>
            {activeVisits.map((v) => (
              <option key={v.id} value={v.id}>
                {v.patientName} · {v.stage}
              </option>
            ))}
          </select>
        </label>
      </div>

      {note && (
        <p className="rounded-xl bg-[#f2faf8] px-4 py-3 text-sm text-[var(--teal-deep)]">
          {note}
        </p>
      )}

      <section className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {WORK_ACTIONS.map((a) => (
          <button
            key={a.type}
            type="button"
            disabled={busy || !visitId}
            className="panel p-4 text-left transition hover:-translate-y-0.5 disabled:opacity-50"
            onClick={() => void fire(a.type)}
          >
            <p className="font-semibold">{a.label}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{a.hint}</p>
            <p className="mt-2 text-xs text-[var(--teal)]">{a.type}</p>
          </button>
        ))}
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3 font-semibold">
          Event log (newest first)
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>When</th>
                <th>Visit</th>
                <th>Event</th>
              </tr>
            </thead>
            <tbody>
              {store.journeyEvents.slice(0, 20).map((e) => {
                const visit = store.visits.find((v) => v.id === e.visitId);
                return (
                  <tr key={e.id}>
                    <td className="text-sm text-[var(--muted)]">
                      {new Date(e.createdAt).toLocaleString()}
                    </td>
                    <td>{visit?.patientName || e.visitId}</td>
                    <td>
                      <StatusPill tone="info">{e.type}</StatusPill>
                    </td>
                  </tr>
                );
              })}
              {store.journeyEvents.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-[var(--muted)]">
                    No events yet — check a patient in.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
