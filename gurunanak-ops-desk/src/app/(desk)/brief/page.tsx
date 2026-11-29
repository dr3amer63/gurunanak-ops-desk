"use client";

import { useState } from "react";
import { useOpsDb } from "@/lib/db/client";

export default function BriefPage() {
  const { store, refresh } = useOpsDb();
  const [visitId, setVisitId] = useState("");
  const [assessment, setAssessment] = useState("");
  const [plan, setPlan] = useState("");
  const [note, setNote] = useState<string | null>(null);

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  const brief =
    store.visitBriefs.find((b) => b.visitId === visitId) ||
    store.visitBriefs[0];
  const activeId = visitId || brief?.visitId || "";

  async function saveAmend() {
    if (!activeId) return;
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitId: activeId,
        type: "brief.amended",
        payload: {
          assessment: assessment || brief?.assessment,
          plan: plan || brief?.plan,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNote(data.error || "Failed");
      return;
    }
    setNote("Brief amended and saved to DB");
    await refresh();
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Visit brief</h1>
        <p className="mt-1 text-[var(--muted)]">
          One living note compiled from Synthea history + today’s hospital
          events — so doctors don’t hunt scattered step notes.
        </p>
      </section>

      <label className="panel block p-4 text-sm">
        <span className="mb-1 block font-medium">Visit</span>
        <select
          className="input"
          value={activeId}
          onChange={(e) => {
            setVisitId(e.target.value);
            const b = store.visitBriefs.find((x) => x.visitId === e.target.value);
            setAssessment(b?.assessment || "");
            setPlan(b?.plan || "");
          }}
        >
          <option value="">Select visit with brief</option>
          {store.visitBriefs.map((b) => (
            <option key={b.visitId} value={b.visitId}>
              {b.patientName}
            </option>
          ))}
        </select>
      </label>

      {!brief && (
        <p className="text-[var(--muted)]">
          No briefs yet. Check in a patient and fire hospital events.
        </p>
      )}

      {brief && (
        <article className="panel space-y-4 p-5">
          <header>
            <h2 className="text-2xl">{brief.patientName}</h2>
            <p className="text-[var(--muted)]">{brief.whyHere}</p>
          </header>

          <section>
            <h3 className="font-semibold">History</h3>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {brief.history.length === 0 && <li>No chronic conditions listed</li>}
              {brief.history.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-semibold">Today’s path</h3>
            <ol className="mt-1 list-decimal pl-5 text-sm">
              {brief.todayPath.map((p, i) => (
                <li key={`${p}-${i}`}>{p}</li>
              ))}
            </ol>
          </section>

          <section>
            <h3 className="font-semibold">Labs</h3>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {brief.labs.length === 0 && <li>No labs on this visit yet</li>}
              {brief.labs.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="font-semibold">Open actions</h3>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {brief.openActions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>

          <section className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Assessment (short)</span>
              <textarea
                className="input min-h-[80px]"
                value={assessment}
                onChange={(e) => setAssessment(e.target.value)}
                placeholder={brief.assessment || "Amend briefly…"}
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Plan (short)</span>
              <textarea
                className="input min-h-[80px]"
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                placeholder={brief.plan || "Next steps…"}
              />
            </label>
          </section>

          <button type="button" className="btn btn-primary" onClick={() => void saveAmend()}>
            Save amendment
          </button>
          {note && <p className="text-sm text-[var(--teal-deep)]">{note}</p>}
          <p className="text-xs text-[var(--muted)]">
            Updated {new Date(brief.updatedAt).toLocaleString()}
          </p>
        </article>
      )}
    </div>
  );
}
