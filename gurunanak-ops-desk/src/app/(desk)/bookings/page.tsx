"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import { getFreeSlots } from "@/lib/db/slots";
import type { Specialty } from "@/lib/db/types";
import { formatWhen, relativeAge } from "@/lib/format";

export default function BookingsPage() {
  const { store, lang, refresh } = useOpsDb();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const open = useMemo(
    () =>
      store?.bookings.filter((b) =>
        ["new", "callback", "propose_new"].includes(b.status)
      ) || [],
    [store]
  );

  const confirming = store?.bookings.find((b) => b.id === confirmingId);
  const slots =
    store && confirming
      ? getFreeSlots({
          slots: store.slots,
          clinic: confirming.clinic,
          specialty: confirming.specialty as Specialty | undefined,
        }).slice(0, 6)
      : [];

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  async function confirm(slotId: string) {
    const res = await fetch("/api/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirm_booking",
        bookingId: confirmingId,
        slotId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed");
      return;
    }
    setMsg(`Confirmed ${data.booking?.patientName} → ${slotId}`);
    setConfirmingId(null);
    await refresh();
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Booking inbox</h1>
        <p className="mt-1 text-[var(--muted)]">
          Slots come from doctor working-day rules. Confirm writes to Live DB.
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
                <th>Clinic</th>
                <th>Status</th>
                <th>Age</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {open.map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-semibold">{b.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {b.phone} · {b.language.toUpperCase()} · {b.channel}
                    </p>
                  </td>
                  <td>
                    {b.clinic}
                    {b.preferredDay && (
                      <p className="text-xs text-[var(--muted)]">{b.preferredDay}</p>
                    )}
                  </td>
                  <td>
                    <StatusPill tone={b.status === "callback" ? "warn" : "info"}>
                      {b.status}
                    </StatusPill>
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(b.createdAt, lang)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setConfirmingId(b.id)}
                    >
                      Confirm
                    </button>
                  </td>
                </tr>
              ))}
              {open.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--muted)]">
                    Inbox clear
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="mb-3 text-xl">Free slots (rule-generated)</h2>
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

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="panel w-full max-w-lg p-5">
            <h3 className="text-xl">Confirm — {confirming.patientName}</h3>
            <div className="mt-4 space-y-2">
              {slots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] px-3 py-3 text-left hover:border-[var(--teal)]"
                  onClick={() => void confirm(s.id)}
                >
                  <span>
                    <span className="block font-semibold">
                      {formatWhen(s.startsAt, lang)}
                    </span>
                    <span className="text-sm text-[var(--muted)]">
                      {s.doctorName}
                    </span>
                  </span>
                  <span className="btn btn-primary">Confirm</span>
                </button>
              ))}
              {slots.length === 0 && (
                <p className="text-sm text-[var(--muted)]">No free slots</p>
              )}
            </div>
            <button
              type="button"
              className="btn btn-ghost mt-4"
              onClick={() => setConfirmingId(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
