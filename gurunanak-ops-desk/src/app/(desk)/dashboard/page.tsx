"use client";

import Link from "next/link";
import { useOpsDb } from "@/lib/db/client";

export default function DashboardPage() {
  const { store, loading } = useOpsDb();
  if (loading || !store) return <p className="text-[var(--muted)]">…</p>;

  const open = store.bookings.filter((b) =>
    ["new", "callback", "propose_new"].includes(b.status)
  ).length;
  const waiting = store.referrals.filter((r) =>
    ["referred", "contacted", "missed"].includes(r.status)
  ).length;
  const visits = store.visits.filter((v) => v.stage !== "completed").length;
  const calls = store.callSessions.length;

  const stats = [
    { href: "/agent", label: "Inbox", value: open },
    { href: "/agent", label: "Referrals", value: waiting },
    { href: "/journey", label: "In line", value: visits },
    { href: "/db", label: "Calls", value: calls },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Desk</h1>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="panel block p-4">
            <p className="text-xs uppercase text-[var(--muted)]">{s.label}</p>
            <p className="brand-font text-3xl text-[var(--teal-deep)]">{s.value}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
