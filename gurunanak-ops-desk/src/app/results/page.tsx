"use client";

import { useMemo, useState } from "react";
import { FlagBadge, StatusPill } from "@/components/Badges";
import {
  formatWhen,
  labelFlag,
  labelStep,
  relativeAge,
} from "@/lib/format";
import { t } from "@/lib/i18n";
import { useOps } from "@/lib/store";
import type { ResultStep } from "@/lib/types";

const steps: ResultStep[] = [
  "ordered",
  "sample_collected",
  "in_lab",
  "ready",
  "collected",
];

export default function ResultsPage() {
  const { lang, data } = useOps();
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return data.results;
    return data.results.filter(
      (r) =>
        r.patientName.toLowerCase().includes(needle) ||
        r.phone.includes(needle) ||
        r.receiptNo.toLowerCase().includes(needle) ||
        r.testName.toLowerCase().includes(needle)
    );
  }, [data.results, q]);

  const selected = filtered[0];

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">{t(lang, "resultsTitle")}</h1>
        <p className="mt-1 text-[var(--muted)]">{t(lang, "resultsSub")}</p>
      </section>

      <section className="panel p-4">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Reception lookup</span>
          <input
            className="input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t(lang, "searchPlaceholder")}
          />
        </label>
      </section>

      {selected && (
        <section className="panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm uppercase tracking-wide text-[var(--muted)]">
                Latest journey
              </p>
              <h2 className="text-2xl">
                {selected.patientName} · {selected.receiptNo}
              </h2>
              <p className="text-[var(--muted)]">{selected.testName}</p>
            </div>
            <FlagBadge
              flag={selected.flag}
              label={labelFlag(selected.flag, lang)}
            />
          </div>

          <ol className="mt-6 grid gap-2 md:grid-cols-5">
            {steps.map((step, i) => {
              const currentIdx = steps.indexOf(selected.step);
              const done = i <= currentIdx;
              const current = i === currentIdx;
              return (
                <li
                  key={step}
                  className={`rounded-xl border px-3 py-3 ${
                    current
                      ? "border-[var(--teal)] bg-[#f2faf8]"
                      : done
                        ? "border-[var(--mint)] bg-white"
                        : "border-[var(--line)] bg-[var(--paper)] opacity-60"
                  }`}
                >
                  <p className="text-xs font-semibold text-[var(--muted)]">
                    Step {i + 1}
                  </p>
                  <p className="mt-1 font-semibold">{labelStep(step, lang)}</p>
                  {current && (
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {relativeAge(selected.updatedAt, lang)}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>

          {selected.step === "ready" && (
            <p className="mt-4 rounded-xl bg-[var(--mint)] px-4 py-3 text-sm text-[var(--teal-deep)]">
              Reception script: {t(lang, "scriptReady")}
            </p>
          )}
          {selected.flag !== "on_track" && (
            <p className="mt-4 rounded-xl bg-[#fff1df] px-4 py-3 text-sm text-[#8a5200]">
              Expected ready {formatWhen(selected.expectedReadyAt, lang)}. Flag:{" "}
              {labelFlag(selected.flag, lang)}.
            </p>
          )}
        </section>
      )}

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{t(lang, "patient")}</th>
                <th>Receipt</th>
                <th>Test</th>
                <th>{t(lang, "step")}</th>
                <th>{t(lang, "flag")}</th>
                <th>{t(lang, "updated")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td>
                    <p className="font-semibold">{r.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">{r.phone}</p>
                  </td>
                  <td>{r.receiptNo}</td>
                  <td>{r.testName}</td>
                  <td>
                    <StatusPill tone="info">{labelStep(r.step, lang)}</StatusPill>
                  </td>
                  <td>
                    <FlagBadge flag={r.flag} label={labelFlag(r.flag, lang)} />
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(r.updatedAt, lang)}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                    {t(lang, "noMatches")}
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
