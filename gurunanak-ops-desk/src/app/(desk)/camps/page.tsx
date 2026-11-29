"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import { relativeAge } from "@/lib/format";
import type { OutreachOutcome } from "@/lib/db/types";

export default function CampsPage() {
  const { store, lang, refresh } = useOpsDb();
  const [msg, setMsg] = useState<string | null>(null);

  const queue = useMemo(() => {
    if (!store) return [];
    return store.referrals
      .filter((r) => ["referred", "contacted", "missed", "booked"].includes(r.status))
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [store]);

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  async function feedback(referralId: string, outcome: OutreachOutcome) {
    const res = await fetch("/api/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_outreach_feedback",
        referralId,
        outcome,
        notes: `Manual desk outcome: ${outcome}`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed");
      return;
    }
    setMsg(`Saved feedback ${outcome} for ${data.referral?.patientName}`);
    await refresh();
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Camp-to-clinic pipeline</h1>
        <p className="mt-1 text-[var(--muted)]">
          Oldest referrals first. Outcomes and agent feedback land in the DB.
        </p>
      </section>

      {msg && (
        <p className="rounded-xl bg-[#f2faf8] px-4 py-3 text-sm text-[var(--teal-deep)]">
          {msg}
        </p>
      )}

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Condition</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Waiting since</th>
                <th>Feedback</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((r) => (
                <tr key={r.id}>
                  <td>
                    <p className="font-semibold">{r.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {r.phone} · {r.campName}
                    </p>
                    {r.lastOutcome && (
                      <p className="mt-1 text-xs text-[var(--teal-deep)]">
                        {r.lastOutcome}
                      </p>
                    )}
                  </td>
                  <td className="capitalize">{r.condition.replace("_", " ")}</td>
                  <td>
                    <StatusPill
                      tone={
                        r.urgency === "critical"
                          ? "danger"
                          : r.urgency === "high"
                            ? "warn"
                            : "neutral"
                      }
                    >
                      {r.urgency}
                    </StatusPill>
                  </td>
                  <td>
                    <StatusPill tone="info">{r.status}</StatusPill>
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(r.createdAt, lang)}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void feedback(r.id, "reached")}
                      >
                        Reached
                      </button>
                      <button
                        type="button"
                        className="btn btn-warn"
                        onClick={() => void feedback(r.id, "no_answer")}
                      >
                        No answer
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => void feedback(r.id, "booked")}
                      >
                        Booked
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
