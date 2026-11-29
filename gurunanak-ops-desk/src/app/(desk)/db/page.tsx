"use client";

import { useOpsDb } from "@/lib/db/client";

export default function DbPage() {
  const { store, refresh, resetDemo, loading } = useOpsDb();

  if (loading || !store) {
    return <p className="text-[var(--muted)]">Loading Live DB…</p>;
  }

  const tables = [
    { name: "patients", rows: store.patients.length },
    { name: "doctors", rows: store.doctors.length },
    { name: "slots", rows: store.slots.length },
    { name: "bookings", rows: store.bookings.length },
    { name: "referrals", rows: store.referrals.length },
    { name: "outreach_feedback", rows: store.outreachFeedback.length },
    { name: "call_sessions", rows: store.callSessions.length },
    { name: "lab_orders", rows: store.labOrders.length },
    { name: "visits", rows: store.visits.length },
    { name: "journey_events", rows: store.journeyEvents.length },
    { name: "visit_briefs", rows: store.visitBriefs.length },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Live DB</h1>
          <p className="mt-1 text-[var(--muted)]">
            File-backed store at <code>data/ops-store.json</code>. Source:{" "}
            {store.meta.source}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => void refresh()}>
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void resetDemo()}
          >
            Reset seed
          </button>
        </div>
      </section>

      <section className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
        {tables.map((t) => (
          <div key={t.name} className="panel px-3 py-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {t.name}
            </p>
            <p className="brand-font mt-1 text-2xl text-[var(--teal-deep)]">
              {t.rows}
            </p>
          </div>
        ))}
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3 font-semibold">
          Recent bookings
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Clinic</th>
                <th>Status</th>
                <th>Slot</th>
                <th>Channel</th>
              </tr>
            </thead>
            <tbody>
              {store.bookings.slice(0, 15).map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-medium">{b.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">{b.id}</p>
                  </td>
                  <td>{b.clinic}</td>
                  <td>{b.status}</td>
                  <td className="text-sm">{b.slotId || "—"}</td>
                  <td>{b.channel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3 font-semibold">
          Call sessions
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Purpose</th>
                <th>Lang</th>
                <th>Outcome</th>
                <th>Last line</th>
              </tr>
            </thead>
            <tbody>
              {store.callSessions.slice(0, 12).map((c) => (
                <tr key={c.id}>
                  <td>
                    {c.purpose} / {c.direction}
                  </td>
                  <td>{c.language}</td>
                  <td>{c.outcome || "—"}</td>
                  <td className="max-w-md truncate text-sm">
                    {c.transcript[c.transcript.length - 1]?.text || "—"}
                  </td>
                </tr>
              ))}
              {store.callSessions.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[var(--muted)]">
                    No calls in DB yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3 font-semibold">
          Outreach feedback
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Referral</th>
                <th>Outcome</th>
                <th>Notes</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {store.outreachFeedback.slice(0, 12).map((f) => (
                <tr key={f.id}>
                  <td>{f.referralId}</td>
                  <td>{f.outcome}</td>
                  <td>{f.notes}</td>
                  <td className="text-sm">
                    {new Date(f.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {store.outreachFeedback.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[var(--muted)]">
                    No outreach feedback yet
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
