"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import { relativeAge } from "@/lib/format";

export default function CampsPage() {
  const { store, lang, refresh } = useOpsDb();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const queue = useMemo(() => {
    if (!store) return [];
    return store.referrals
      .filter((r) =>
        ["referred", "contacted", "missed", "booked"].includes(r.status)
      )
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [store]);

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  async function autoNext() {
    setBusy(true);
    try {
      const res = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "auto_outreach_next" }),
      });
      const data = await res.json();
      setMsg(data.reply || "Done");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Camp-to-clinic pipeline</h1>
          <p className="mt-1 text-[var(--muted)]">
            Oldest first. Agent auto-books the best slot and stores feedback —
            no manual outcome buttons.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() => void autoNext()}
        >
          {busy ? "…" : "Auto-book next referral"}
        </button>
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
                <th>Last outcome</th>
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
                  </td>
                  <td className="capitalize">
                    {r.condition.replace("_", " ")}
                  </td>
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
                    <StatusPill
                      tone={r.status === "booked" ? "ok" : "info"}
                    >
                      {r.status}
                    </StatusPill>
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(r.createdAt, lang)}
                  </td>
                  <td className="max-w-xs truncate text-sm text-[var(--muted)]">
                    {r.lastOutcome || "—"}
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
