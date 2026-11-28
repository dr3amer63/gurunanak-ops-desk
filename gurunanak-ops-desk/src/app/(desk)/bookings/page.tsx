"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/Badges";
import {
  confirmSms,
  formatWhen,
  labelBookingStatus,
  labelChannel,
  relativeAge,
} from "@/lib/format";
import { t } from "@/lib/i18n";
import { useOps } from "@/lib/store";
import type { Channel, Language } from "@/lib/types";

export default function BookingsPage() {
  const { lang, data, updateBooking, addBooking, freeSlots } = useOps();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [smsPreview, setSmsPreview] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const open = useMemo(
    () =>
      data.bookings.filter((b) =>
        ["new", "callback", "propose_new"].includes(b.status)
      ),
    [data.bookings]
  );

  const confirming = data.bookings.find((b) => b.id === confirmingId);
  const slots = confirming ? freeSlots(confirming.clinic) : [];

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl">{t(lang, "bookingsTitle")}</h1>
          <p className="mt-1 text-[var(--muted)]">{t(lang, "bookingsSub")}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowForm((v) => !v)}
        >
          {t(lang, "addBooking")}
        </button>
      </section>

      {showForm && (
        <PhoneRequestForm
          lang={lang}
          onCancel={() => setShowForm(false)}
          onSave={(payload) => {
            addBooking(payload);
            setShowForm(false);
          }}
        />
      )}

      {smsPreview && (
        <div className="panel border-[var(--teal)] bg-[#f2faf8] p-4">
          <p className="text-sm font-semibold text-[var(--teal-deep)]">
            SMS / WhatsApp preview
          </p>
          <p className="mt-2 text-sm">{smsPreview}</p>
          <button
            type="button"
            className="btn btn-ghost mt-3"
            onClick={() => setSmsPreview(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="panel overflow-hidden">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>{t(lang, "patient")}</th>
                <th>{t(lang, "channel")}</th>
                <th>{t(lang, "clinic")}</th>
                <th>{t(lang, "status")}</th>
                <th>{t(lang, "updated")}</th>
                <th>{t(lang, "actions")}</th>
              </tr>
            </thead>
            <tbody>
              {open.map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-semibold">{b.patientName}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {b.phone} · {b.language.toUpperCase()}
                    </p>
                    {b.notes && (
                      <p className="mt-1 text-xs text-[var(--muted)]">{b.notes}</p>
                    )}
                  </td>
                  <td>{labelChannel(b.channel, lang)}</td>
                  <td>
                    <p>{b.clinic}</p>
                    {b.preferredDay && (
                      <p className="text-xs text-[var(--muted)]">{b.preferredDay}</p>
                    )}
                  </td>
                  <td>
                    <StatusPill tone={b.status === "callback" ? "warn" : "info"}>
                      {labelBookingStatus(b.status, lang)}
                    </StatusPill>
                  </td>
                  <td className="text-sm text-[var(--muted)]">
                    {relativeAge(b.createdAt, lang)}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setConfirmingId(b.id)}
                      >
                        {t(lang, "confirm")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-warn"
                        onClick={() => updateBooking(b.id, "callback")}
                      >
                        {t(lang, "callback")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => updateBooking(b.id, "propose_new")}
                      >
                        {t(lang, "propose")}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => updateBooking(b.id, "declined")}
                      >
                        {t(lang, "decline")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {open.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                    {t(lang, "emptyInbox")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="mb-3 text-xl">{t(lang, "freeSlots")}</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {data.slots
            .filter((s) => !s.taken)
            .map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3"
              >
                <p className="font-semibold">{s.clinic}</p>
                <p className="text-sm text-[var(--muted)]">{s.doctor}</p>
                <p className="mt-1 text-sm">{formatWhen(s.startsAt, lang)}</p>
              </div>
            ))}
        </div>
      </section>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-4 sm:items-center">
          <div className="panel w-full max-w-lg p-5">
            <h3 className="text-xl">
              {t(lang, "confirm")} — {confirming.patientName}
            </h3>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {confirming.clinic} · {confirming.language.toUpperCase()}
            </p>
            <div className="mt-4 space-y-2">
              {slots.length === 0 && (
                <p className="text-sm text-[var(--muted)]">
                  No free slots for this clinic. Propose a new time instead.
                </p>
              )}
              {slots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] px-3 py-3 text-left hover:border-[var(--teal)] hover:bg-[#f2faf8]"
                  onClick={() => {
                    updateBooking(confirming.id, "confirmed", s.id);
                    setSmsPreview(
                      confirmSms(
                        confirming.patientName,
                        formatWhen(s.startsAt, confirming.language),
                        confirming.clinic,
                        confirming.language
                      )
                    );
                    setConfirmingId(null);
                  }}
                >
                  <span>
                    <span className="block font-semibold">
                      {formatWhen(s.startsAt, lang)}
                    </span>
                    <span className="text-sm text-[var(--muted)]">{s.doctor}</span>
                  </span>
                  <span className="btn btn-primary">{t(lang, "confirm")}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-ghost mt-4"
              onClick={() => setConfirmingId(null)}
            >
              {t(lang, "cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PhoneRequestForm({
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
    channel: Channel;
    clinic: string;
    preferredDay?: string;
    notes?: string;
  }) => void;
}) {
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<Language>(lang);
  const [clinic, setClinic] = useState("Diabetes Clinic");
  const [preferredDay, setPreferredDay] = useState("");
  const [notes, setNotes] = useState("");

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
          channel: "phone",
          clinic,
          preferredDay: preferredDay || undefined,
          notes: notes || undefined,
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
        <span className="mb-1 block font-medium">{t(lang, "clinic")}</span>
        <select
          className="input"
          value={clinic}
          onChange={(e) => setClinic(e.target.value)}
        >
          <option>Diabetes Clinic</option>
          <option>Blood Pressure Clinic</option>
          <option>General Outpatient</option>
        </select>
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
        <span className="mb-1 block font-medium">Preferred time</span>
        <input
          className="input"
          value={preferredDay}
          onChange={(e) => setPreferredDay(e.target.value)}
          placeholder="Tomorrow morning / Kesho asubuhi"
        />
      </label>
      <label className="block text-sm md:col-span-2">
        <span className="mb-1 block font-medium">Notes</span>
        <input
          className="input"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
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
