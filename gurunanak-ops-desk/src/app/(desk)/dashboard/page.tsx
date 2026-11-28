"use client";

import Link from "next/link";
import { FlagBadge, StatusPill } from "@/components/Badges";
import {
  labelBookingStatus,
  labelCampStatus,
  labelFlag,
  labelStep,
  relativeAge,
} from "@/lib/format";
import { t } from "@/lib/i18n";
import { useOps } from "@/lib/store";

export default function HomePage() {
  const { lang, data } = useOps();

  const openBookings = data.bookings.filter((b) =>
    ["new", "callback", "propose_new"].includes(b.status)
  );
  const waiting = data.referrals.filter((r) =>
    ["referred", "contacted", "missed"].includes(r.status)
  );
  const stuck = data.results.filter((r) => r.flag !== "on_track");

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl text-[var(--ink)]">{t(lang, "overviewTitle")}</h1>
        <p className="mt-1 text-[var(--muted)]">{t(lang, "overviewSub")}</p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <StatCard
          href="/bookings"
          label={t(lang, "openBookings")}
          value={openBookings.length}
          hint={
            openBookings[0]
              ? `${openBookings[0].patientName} · ${relativeAge(openBookings[0].createdAt, lang)}`
              : t(lang, "emptyInbox")
          }
        />
        <StatCard
          href="/camps"
          label={t(lang, "waitingReferrals")}
          value={waiting.length}
          hint={
            waiting[0]
              ? `${waiting[0].patientName} · ${waiting[0].urgency}`
              : t(lang, "emptyWaiting")
          }
        />
        <StatCard
          href="/results"
          label={t(lang, "stuckResults")}
          value={stuck.length}
          hint={
            stuck[0]
              ? `${stuck[0].receiptNo} · ${labelFlag(stuck[0].flag, lang)}`
              : "All on track"
          }
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl">{t(lang, "bookingsTitle")}</h2>
            <Link href="/bookings" className="btn btn-ghost">
              Open
            </Link>
          </div>
          <ul className="space-y-3">
            {openBookings.slice(0, 4).map((b) => (
              <li
                key={b.id}
                className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-3 last:border-0 last:pb-0"
              >
                <div>
                  <p className="font-semibold">{b.patientName}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {b.clinic} · {b.language.toUpperCase()} ·{" "}
                    {relativeAge(b.createdAt, lang)}
                  </p>
                </div>
                <StatusPill tone={b.status === "callback" ? "warn" : "info"}>
                  {labelBookingStatus(b.status, lang)}
                </StatusPill>
              </li>
            ))}
            {openBookings.length === 0 && (
              <p className="text-sm text-[var(--muted)]">{t(lang, "emptyInbox")}</p>
            )}
          </ul>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl">{t(lang, "campsTitle")}</h2>
            <Link href="/camps" className="btn btn-ghost">
              Open
            </Link>
          </div>
          <ul className="space-y-3">
            {waiting.slice(0, 4).map((r) => (
              <li
                key={r.id}
                className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-3 last:border-0 last:pb-0"
              >
                <div>
                  <p className="font-semibold">{r.patientName}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {r.condition.replace("_", " ")} · {r.campName}
                  </p>
                </div>
                <StatusPill
                  tone={
                    r.urgency === "critical"
                      ? "danger"
                      : r.status === "missed"
                        ? "warn"
                        : "info"
                  }
                >
                  {labelCampStatus(r.status, lang)}
                </StatusPill>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl">{t(lang, "resultsTitle")}</h2>
          <Link href="/results" className="btn btn-ghost">
            Open
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{t(lang, "patient")}</th>
                <th>Receipt</th>
                <th>{t(lang, "step")}</th>
                <th>{t(lang, "flag")}</th>
              </tr>
            </thead>
            <tbody>
              {data.results.slice(0, 5).map((r) => (
                <tr key={r.id}>
                  <td>
                    <p className="font-medium">{r.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">{r.testName}</p>
                  </td>
                  <td>{r.receiptNo}</td>
                  <td>{labelStep(r.step, lang)}</td>
                  <td>
                    <FlagBadge flag={r.flag} label={labelFlag(r.flag, lang)} />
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

function StatCard({
  href,
  label,
  value,
  hint,
}: {
  href: string;
  label: string;
  value: number;
  hint: string;
}) {
  return (
    <Link href={href} className="panel block p-5 transition hover:-translate-y-0.5">
      <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
        {label}
      </p>
      <p className="brand-font mt-2 text-4xl text-[var(--teal-deep)]">{value}</p>
      <p className="mt-2 text-sm text-[var(--muted)]">{hint}</p>
    </Link>
  );
}
