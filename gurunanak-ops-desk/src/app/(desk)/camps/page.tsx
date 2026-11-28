"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/Badges";
import { formatWhen, labelCampStatus, relativeAge } from "@/lib/format";
import { t } from "@/lib/i18n";
import { useOps } from "@/lib/store";
import type { CampReferral, Language } from "@/lib/types";

const pipeline: CampReferral["status"][] = [
  "referred",
  "contacted",
  "booked",
  "attended",
  "missed",
  "closed",
];

export default function CampsPage() {
  const { lang, data, updateReferral, addReferral } = useOps();
  const [filter, setFilter] = useState<"active" | "all">("active");
  const [showForm, setShowForm] = useState(false);

  const rows = useMemo(() => {
    const sorted = [...data.referrals].sort((a, b) => {
      const urgencyRank = { critical: 0, high: 1, routine: 2 };
      if (urgencyRank[a.urgency] !== urgencyRank[b.urgency]) {
        return urgencyRank[a.urgency] - urgencyRank[b.urgency];
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    if (filter === "all") return sorted;
    return sorted.filter((r) =>
      ["referred", "contacted", "booked", "missed"].includes(r.status)
    );
  }, [data.referrals, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const s of pipeline) c[s] = 0;
    for (const r of data.referrals) c[r.status] += 1;
    return c;
  }, [data.referrals]);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">{t(lang, "campsTitle")}</h1>
          <p className="mt-1 text-[var(--muted)]">{t(lang, "campsSub")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`btn ${filter === "active" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setFilter("active")}
          >
            Active
          </button>
          <button
            type="button"
            className={`btn ${filter === "all" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowForm((v) => !v)}
          >
            {t(lang, "addReferral")}
          </button>
        </div>
      </section>

      <section className="grid gap-2 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {pipeline.map((s) => (
          <div key={s} className="panel px-3 py-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {labelCampStatus(s, lang)}
            </p>
            <p className="brand-font mt-1 text-2xl text-[var(--teal-deep)]">
              {counts[s]}
            </p>
          </div>
        ))}
      </section>

      {showForm && (
        <ReferralForm
          lang={lang}
          onCancel={() => setShowForm(false)}
          onSave={(payload) => {
            addReferral(payload);
            setShowForm(false);
          }}
        />
      )}

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{t(lang, "patient")}</th>
                <th>{t(lang, "condition")}</th>
                <th>{t(lang, "urgency")}</th>
                <th>{t(lang, "status")}</th>
                <th>{t(lang, "updated")}</th>
                <th>{t(lang, "actions")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <p className="font-semibold">{r.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {r.phone} · {r.language.toUpperCase()}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">{r.campName}</p>
                    {r.lastOutcome && (
                      <p className="mt-1 text-xs text-[var(--teal-deep)]">
                        {r.lastOutcome}
                      </p>
                    )}
                  </td>
                  <td className="capitalize">{r.condition.replace("_", " ")}</td>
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
                      tone={
                        r.status === "missed"
                          ? "warn"
                          : r.status === "booked" || r.status === "attended"
                            ? "ok"
                            : "info"
                      }
                    >
                      {labelCampStatus(r.status, lang)}
                    </StatusPill>
                    {r.appointmentAt && (
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {formatWhen(r.appointmentAt, lang)}
                      </p>
                    )}
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(r.updatedAt, lang)}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {r.status === "referred" && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() =>
                            updateReferral(
                              r.id,
                              "contacted",
                              "Reached by phone"
                            )
                          }
                        >
                          {t(lang, "markContacted")}
                        </button>
                      )}
                      {(r.status === "referred" || r.status === "contacted") && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() =>
                            updateReferral(
                              r.id,
                              "booked",
                              "Booked into clinic"
                            )
                          }
                        >
                          {t(lang, "markBooked")}
                        </button>
                      )}
                      {r.status === "booked" && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() =>
                              updateReferral(r.id, "attended", "Attended clinic")
                            }
                          >
                            {t(lang, "markAttended")}
                          </button>
                          <button
                            type="button"
                            className="btn btn-warn"
                            onClick={() =>
                              updateReferral(r.id, "missed", "No-show")
                            }
                          >
                            {t(lang, "markMissed")}
                          </button>
                        </>
                      )}
                      {r.status === "missed" && (
                        <button
                          type="button"
                          className="btn btn-warn"
                          onClick={() =>
                            updateReferral(
                              r.id,
                              "contacted",
                              "Rebook outreach started"
                            )
                          }
                        >
                          {t(lang, "rebook")}
                        </button>
                      )}
                      {r.status !== "closed" && (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => updateReferral(r.id, "closed", "Closed")}
                        >
                          {t(lang, "close")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                    {t(lang, "emptyWaiting")}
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

function ReferralForm({
  lang,
  onCancel,
  onSave,
}: {
  lang: Language;
  onCancel: () => void;
  onSave: (payload: {
    patientName: string;
    phone: string;
    language: Language;
    condition: CampReferral["condition"];
    urgency: CampReferral["urgency"];
    campName: string;
    preferredCallTime?: string;
  }) => void;
}) {
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<Language>(lang);
  const [condition, setCondition] =
    useState<CampReferral["condition"]>("diabetes");
  const [urgency, setUrgency] =
    useState<CampReferral["urgency"]>("high");
  const [campName, setCampName] = useState(
    "Eastlands Diabetes Camp — Nov 2026"
  );
  const [preferredCallTime, setPreferredCallTime] = useState("Morning");

  return (
    <form
      className="panel grid gap-3 p-5 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!patientName.trim() || !phone.trim()) return;
        onSave({
          patientName: patientName.trim(),
          phone: phone.trim(),
          language,
          condition,
          urgency,
          campName,
          preferredCallTime,
        });
      }}
    >
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{t(lang, "patient")}</span>
        <input
          className="input"
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Phone</span>
        <input
          className="input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{t(lang, "condition")}</span>
        <select
          className="input"
          value={condition}
          onChange={(e) =>
            setCondition(e.target.value as CampReferral["condition"])
          }
        >
          <option value="diabetes">Diabetes</option>
          <option value="blood_pressure">Blood pressure</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{t(lang, "urgency")}</span>
        <select
          className="input"
          value={urgency}
          onChange={(e) =>
            setUrgency(e.target.value as CampReferral["urgency"])
          }
        >
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="routine">Routine</option>
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Camp</span>
        <input
          className="input"
          value={campName}
          onChange={(e) => setCampName(e.target.value)}
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">{t(lang, "language")}</span>
        <select
          className="input"
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
        >
          <option value="en">English</option>
          <option value="sw">Kiswahili</option>
        </select>
      </label>
      <label className="block text-sm md:col-span-2">
        <span className="mb-1 block font-medium">Preferred call time</span>
        <input
          className="input"
          value={preferredCallTime}
          onChange={(e) => setPreferredCallTime(e.target.value)}
        />
      </label>
      <div className="flex gap-2 md:col-span-2">
        <button type="submit" className="btn btn-primary">
          {t(lang, "save")}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {t(lang, "cancel")}
        </button>
      </div>
    </form>
  );
}
