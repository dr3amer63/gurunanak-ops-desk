"use client";

import { useState } from "react";
import { useOpsDb } from "@/lib/db/client";
import type { HospitalEventType } from "@/lib/db/types";

const ACTIONS: { type: HospitalEventType; label: string }[] = [
  { type: "consult.started", label: "Consult" },
  { type: "lab.ordered", label: "Order lab" },
  { type: "specimen.collected", label: "Sample" },
  { type: "lab.result_posted", label: "Result ready" },
  { type: "results.review_started", label: "Review" },
  { type: "rx.prescribed", label: "Rx" },
  { type: "rx.dispensed", label: "Dispense" },
];

export default function WorkPage() {
  const { store, refresh } = useOpsDb();
  const [patientId, setPatientId] = useState("");
  const [visitId, setVisitId] = useState("");
  const [busy, setBusy] = useState(false);

  if (!store) return <p className="text-[var(--muted)]">…</p>;
  const visits = store.visits.filter((v) => v.stage !== "completed");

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
      if (res.ok) setVisitId(data.visit.id);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function fire(type: HospitalEventType) {
    if (!visitId) return;
    setBusy(true);
    try {
      await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitId,
          type,
          payload:
            type === "lab.ordered"
              ? { testName: "Fasting Blood Sugar" }
              : type === "lab.result_posted"
                ? { value: "6.2 mmol/L" }
                : {},
        }),
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Floor</h1>
      <div className="panel grid gap-3 p-4 md:grid-cols-2">
        <select
          className="input"
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
        >
          <option value="">Patient</option>
          {store.patients.slice(0, 50).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !patientId}
          onClick={() => void checkIn()}
        >
          Check in
        </button>
        <select
          className="input md:col-span-2"
          value={visitId}
          onChange={(e) => setVisitId(e.target.value)}
        >
          <option value="">Visit</option>
          {visits.map((v) => (
            <option key={v.id} value={v.id}>
              {v.patientName} · {v.stage}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <button
            key={a.type}
            type="button"
            className="btn btn-ghost"
            disabled={busy || !visitId}
            onClick={() => void fire(a.type)}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
