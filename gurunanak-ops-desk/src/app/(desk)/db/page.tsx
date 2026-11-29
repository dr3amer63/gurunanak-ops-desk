"use client";

import { useOpsDb } from "@/lib/db/client";

export default function DbPage() {
  const { store, refresh, resetDemo, loading } = useOpsDb();
  if (loading || !store) return <p className="text-[var(--muted)]">…</p>;

  const counts = [
    ["patients", store.patients.length],
    ["bookings", store.bookings.length],
    ["referrals", store.referrals.length],
    ["calls", store.callSessions.length],
    ["visits", store.visits.length],
    ["events", store.journeyEvents.length],
  ] as const;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-3xl">DB</h1>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => void refresh()}>
            Refresh
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void resetDemo()}>
            Reset
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {counts.map(([name, n]) => (
          <div key={name} className="panel p-3 text-center">
            <p className="text-xs text-[var(--muted)]">{name}</p>
            <p className="brand-font text-2xl text-[var(--teal-deep)]">{n}</p>
          </div>
        ))}
      </div>
      <div className="panel overflow-hidden">
        <table className="data">
          <thead>
            <tr>
              <th>Booking</th>
              <th>Status</th>
              <th>Channel</th>
            </tr>
          </thead>
          <tbody>
            {store.bookings.slice(0, 12).map((b) => (
              <tr key={b.id}>
                <td>{b.patientName}</td>
                <td>{b.status}</td>
                <td>{b.channel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
