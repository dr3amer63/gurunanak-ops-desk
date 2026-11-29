"use client";

import { useState } from "react";
import { useOpsDb } from "@/lib/db/client";

export default function BriefPage() {
  const { store, refresh } = useOpsDb();
  const [visitId, setVisitId] = useState("");
  const [assessment, setAssessment] = useState("");
  const [plan, setPlan] = useState("");

  if (!store) return <p className="text-[var(--muted)]">…</p>;

  const brief =
    store.visitBriefs.find((b) => b.visitId === visitId) ||
    store.visitBriefs[0];
  const id = visitId || brief?.visitId || "";

  async function save() {
    if (!id) return;
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitId: id,
        type: "brief.amended",
        payload: { assessment, plan },
      }),
    });
    await refresh();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Brief</h1>
      <select
        className="input"
        value={id}
        onChange={(e) => {
          setVisitId(e.target.value);
          const b = store.visitBriefs.find((x) => x.visitId === e.target.value);
          setAssessment(b?.assessment || "");
          setPlan(b?.plan || "");
        }}
      >
        <option value="">Visit</option>
        {store.visitBriefs.map((b) => (
          <option key={b.visitId} value={b.visitId}>
            {b.patientName}
          </option>
        ))}
      </select>

      {brief && (
        <article className="panel space-y-3 p-4 text-sm">
          <p className="text-xl font-semibold">{brief.patientName}</p>
          <p>{brief.whyHere}</p>
          <p className="text-[var(--muted)]">{brief.history.join(" · ")}</p>
          <p>{brief.todayPath.join(" → ")}</p>
          <p>{brief.labs.join(" · ") || "No labs"}</p>
          <textarea
            className="input"
            placeholder="Assessment"
            value={assessment}
            onChange={(e) => setAssessment(e.target.value)}
          />
          <textarea
            className="input"
            placeholder="Plan"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          />
          <button type="button" className="btn btn-primary" onClick={() => void save()}>
            Save
          </button>
        </article>
      )}
    </div>
  );
}
