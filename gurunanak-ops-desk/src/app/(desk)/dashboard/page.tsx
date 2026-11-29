"use client";

import Link from "next/link";
import { StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import { relativeAge } from "@/lib/format";

export default function DashboardPage() {
  const { store, lang, loading } = useOpsDb();
  if (loading || !store) {
    return <p className="text-[var(--muted)]">Loading Ops Store…</p>;
  }

  const openBookings = store.bookings.filter((b) =>
    ["new", "callback", "propose_new"].includes(b.status)
  );
  const waiting = store.referrals
    .filter((r) => ["referred", "contacted", "missed"].includes(r.status))
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  const activeVisits = store.visits.filter((v) => v.stage !== "completed");
  const calls = store.callSessions.slice(0, 5);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Today at the desk</h1>
        <p className="mt-1 text-[var(--muted)]">
          Synthea-backed patients, rule-based slots, agents, and event-driven
          journeys in one DB.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <Stat href="/bookings" label="Open bookings" value={openBookings.length} />
        <Stat href="/camps" label="Outreach waiting" value={waiting.length} />
        <Stat href="/journey" label="Active visits" value={activeVisits.length} />
        <Stat
          href="/db"
          label="Call sessions"
          value={store.callSessions.length}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="mb-3 flex justify-between">
            <h2 className="text-xl">Oldest camp referrals</h2>
            <Link href="/camps" className="btn btn-ghost">
              Open
            </Link>
          </div>
          <ul className="space-y-3">
            {waiting.slice(0, 5).map((r) => (
              <li key={r.id} className="flex justify-between gap-3 border-b border-[var(--line)] pb-3">
                <div>
                  <p className="font-semibold">{r.patientName}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {r.condition} · {relativeAge(r.createdAt, lang)}
                  </p>
                </div>
                <StatusPill tone={r.urgency === "critical" ? "danger" : "info"}>
                  {r.status}
                </StatusPill>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex justify-between">
            <h2 className="text-xl">Recent agent calls</h2>
            <Link href="/agent" className="btn btn-ghost">
              Agent
            </Link>
          </div>
          <ul className="space-y-3">
            {calls.length === 0 && (
              <p className="text-sm text-[var(--muted)]">
                No calls yet — try the Agent page.
              </p>
            )}
            {calls.map((c) => (
              <li key={c.id} className="border-b border-[var(--line)] pb-3">
                <p className="font-semibold">
                  {c.purpose} · {c.direction} · {c.language.toUpperCase()}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {c.outcome || "in progress"} ·{" "}
                  {c.transcript[c.transcript.length - 1]?.text?.slice(0, 80)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Stat({
  href,
  label,
  value,
}: {
  href: string;
  label: string;
  value: number;
}) {
  return (
    <Link href={href} className="panel block p-5 transition hover:-translate-y-0.5">
      <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
        {label}
      </p>
      <p className="brand-font mt-2 text-4xl text-[var(--teal-deep)]">{value}</p>
    </Link>
  );
}
