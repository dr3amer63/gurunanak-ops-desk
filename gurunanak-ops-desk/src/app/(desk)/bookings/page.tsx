"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import { formatWhen, relativeAge } from "@/lib/format";

export default function BookingsPage() {
  const { store, lang, refresh } = useOpsDb();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const open = useMemo(
    () =>
      store?.bookings.filter((b) =>
        ["new", "callback", "propose_new"].includes(b.status)
      ) || [],
    [store]
  );
  const confirmed = useMemo(
    () =>
      store?.bookings.filter((b) => b.status === "confirmed").slice(0, 15) ||
      [],
    [store]
  );

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  async function autoBookInbox() {
    setBusy(true);
    try {
      const res = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "auto_inbox" }),
      });
      const data = await res.json();
      setMsg(data.reply || `Processed ${data.processed}`);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">Booking inbox</h1>
          <p className="mt-1 text-[var(--muted)]">
            Agent auto-books the best rule-based slot. No manual confirm
            buttons.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || open.length === 0}
          onClick={() => void autoBookInbox()}
        >
          {busy ? "…" : `Auto-book open (${open.length})`}
        </button>
      </section>

      {msg && (
        <p className="rounded-xl bg-[#f2faf8] px-4 py-3 text-sm text-[var(--teal-deep)]">
          {msg}
        </p>
      )}

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3 font-semibold">
          Waiting for agent
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Clinic</th>
                <th>Status</th>
                <th>Waiting</th>
              </tr>
            </thead>
            <tbody>
              {open.map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-semibold">{b.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {b.phone} · {b.channel}
                    </p>
                  </td>
                  <td>{b.clinic}</td>
                  <td>
                    <StatusPill tone="info">{b.status}</StatusPill>
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(b.createdAt, lang)}
                  </td>
                </tr>
              ))}
              {open.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[var(--muted)]">
                    Inbox clear
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[var(--line)] px-4 py-3 font-semibold">
          Confirmed (agent / voice)
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Clinic</th>
                <th>Slot</th>
                <th>Channel</th>
              </tr>
            </thead>
            <tbody>
              {confirmed.map((b) => {
                const slot = store.slots.find((s) => s.id === b.slotId);
                return (
                  <tr key={b.id}>
                    <td>{b.patientName}</td>
                    <td>{b.clinic}</td>
                    <td className="text-sm">
                      {slot
                        ? `${formatWhen(slot.startsAt, lang)} · ${slot.doctorName}`
                        : b.slotId || "—"}
                    </td>
                    <td>{b.channel}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="mb-3 text-xl">Free slots (from doctor rules)</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {store.slots
            .filter((s) => !s.taken)
            .slice(0, 9)
            .map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3"
              >
                <p className="font-semibold">{s.clinic}</p>
                <p className="text-sm text-[var(--muted)]">{s.doctorName}</p>
                <p className="mt-1 text-sm">{formatWhen(s.startsAt, lang)}</p>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
