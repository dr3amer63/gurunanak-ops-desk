"use client";

import { useMemo, useState } from "react";
import { FlagBadge, StatusPill } from "@/components/Badges";
import { useOpsDb } from "@/lib/db/client";
import { relativeAge } from "@/lib/format";
import type { ResultFlag } from "@/lib/types";

export default function ResultsPage() {
  const { store, lang } = useOpsDb();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    if (!store) return [];
    const needle = q.trim().toLowerCase();
    return store.labOrders.filter((l) => {
      if (!needle) return true;
      return (
        l.patientName.toLowerCase().includes(needle) ||
        l.phone.includes(needle) ||
        l.receiptNo.toLowerCase().includes(needle) ||
        l.testName.toLowerCase().includes(needle)
      );
    });
  }, [store, q]);

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  function flagFor(l: (typeof rows)[0]): ResultFlag {
    if (l.status === "ready" || l.status === "reviewed") return "on_track";
    const late = Date.now() > new Date(l.expectedReadyAt).getTime();
    if (l.status === "ordered" && late) return "missing";
    if (late) return "delayed";
    return "on_track";
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Result journey</h1>
        <p className="mt-1 text-[var(--muted)]">
          Synthea-mapped labs plus visit-linked orders from hospital events.
        </p>
      </section>

      <section className="panel p-4">
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, phone, or receipt…"
        />
      </section>

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Receipt</th>
                <th>Test</th>
                <th>Status</th>
                <th>Flag</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 40).map((l) => {
                const flag = flagFor(l);
                return (
                  <tr key={l.id}>
                    <td>
                      <p className="font-semibold">{l.patientName}</p>
                      <p className="text-xs text-[var(--muted)]">{l.phone}</p>
                    </td>
                    <td>{l.receiptNo}</td>
                    <td>
                      {l.testName}
                      {l.value && (
                        <p className="text-xs text-[var(--teal-deep)]">{l.value}</p>
                      )}
                    </td>
                    <td>
                      <StatusPill tone="info">{l.status}</StatusPill>
                    </td>
                    <td>
                      <FlagBadge
                        flag={flag}
                        label={
                          flag === "on_track"
                            ? lang === "sw"
                              ? "Iko sawa"
                              : "On track"
                            : flag === "delayed"
                              ? lang === "sw"
                                ? "Imechelewa"
                                : "Delayed"
                              : lang === "sw"
                                ? "Haipatikani"
                                : "Missing"
                        }
                      />
                    </td>
                    <td className="text-sm text-[var(--muted)]">
                      {relativeAge(l.updatedAt, lang)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
