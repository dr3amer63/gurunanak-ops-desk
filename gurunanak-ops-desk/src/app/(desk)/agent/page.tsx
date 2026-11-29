"use client";

import { useEffect, useMemo, useState } from "react";
import { useOpsDb } from "@/lib/db/client";

type Turn = {
  reply: string;
  language: "en" | "sw";
  transcript: { role: "agent" | "caller"; text: string; at: string }[];
  offeredSlots?: {
    id: string;
    label: string;
    clinic: string;
    doctorName: string;
  }[];
  confirmed?: { bookingId?: string; slotId: string };
  toolTrace: string[];
};

type VoiceStatus = {
  paza: boolean;
  azureTts: boolean;
  africastalking: boolean;
  canDial: boolean;
  note: string;
};

export default function AgentPage() {
  const { store, refresh, lang } = useOpsDb();
  const [mode, setMode] = useState<"booking" | "outreach">("booking");
  const [patientId, setPatientId] = useState("");
  const [referralId, setReferralId] = useState("");
  const [message, setMessage] = useState(
    "Habari, nataka miadi ya kliniki ya sukari kesho asubuhi"
  );
  const [turn, setTurn] = useState<Turn | null>(null);
  const [busy, setBusy] = useState(false);
  const [ttsNote, setTtsNote] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [dialNote, setDialNote] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/voice/status")
      .then((r) => r.json())
      .then((d) => setVoiceStatus(d as VoiceStatus))
      .catch(() =>
        setVoiceStatus({
          paza: false,
          azureTts: false,
          africastalking: false,
          canDial: false,
          note: "Could not load voice status",
        })
      );
  }, []);

  const patients = store?.patients.slice(0, 40) || [];
  const outreachQueue = useMemo(() => {
    if (!store) return [];
    return store.referrals
      .filter((r) => ["referred", "contacted", "missed"].includes(r.status))
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [store]);

  async function speak(text: string, language: "en" | "sw") {
    const res = await fetch("/api/tts/azure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    });
    const data = await res.json();
    if (!data.ok) {
      setTtsNote(data.message || "TTS not configured");
      return;
    }
    setTtsNote(`Playing ${data.voice}`);
    const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
    void audio.play();
  }

  async function sendChat() {
    if (!message.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          message,
          patientId: patientId || undefined,
          language: lang,
        }),
      });
      const data = (await res.json()) as Turn;
      setTurn(data);
      await speak(data.reply, data.language);
    } finally {
      setBusy(false);
    }
  }

  async function confirm(choice: number) {
    if (!turn?.offeredSlots?.length) return;
    setBusy(true);
    try {
      const res = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "confirm",
          choice,
          offeredSlotIds: turn.offeredSlots.map((s) => s.id),
          patientId: patientId || undefined,
          language: turn.language,
          priorTranscript: turn.transcript,
          purpose: mode,
        }),
      });
      const data = (await res.json()) as Turn;
      setTurn(data);
      await refresh();
      await speak(data.reply, data.language);

      if (mode === "outreach" && referralId && data.confirmed) {
        await fetch("/api/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_outreach_feedback",
            referralId,
            outcome: "booked",
            notes: "Booked via outreach agent",
            transcript: data.transcript,
            appointmentAt: store?.slots.find((s) => s.id === data.confirmed?.slotId)
              ?.startsAt,
          }),
        });
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function startOutreach() {
    if (!referralId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "outreach", referralId }),
      });
      const data = (await res.json()) as Turn;
      setTurn(data);
      const ref = store?.referrals.find((r) => r.id === referralId);
      if (ref) setPatientId(ref.patientId);
      await speak(data.reply, data.language);
    } finally {
      setBusy(false);
    }
  }

  async function dialLive() {
    setBusy(true);
    setDialNote(null);
    try {
      const res = await fetch("/api/voice/at/outbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "outreach"
            ? { purpose: "outreach", referralId }
            : { purpose: "booking", patientId: patientId || undefined }
        ),
      });
      const data = await res.json();
      if (!data.ok) {
        setDialNote(data.error || data.hint || "Dial failed");
        return;
      }
      setDialNote(
        `Dialing ${data.phone} · session ${data.sessionId}. Patient confirms with phone keypad 1/2/3.`
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Calling agent</h1>
        <p className="mt-1 text-[var(--muted)]">
          Kiswahili-native booking & camp outreach. Text demo always works.
          Live Safaricom/Airtel dial needs Africa&apos;s Talking keys.
        </p>
      </section>

      {voiceStatus && (
        <div className="panel grid gap-2 p-4 text-sm md:grid-cols-3">
          <p>
            <span className="font-semibold">Paza ASR:</span>{" "}
            {voiceStatus.paza ? "HF_TOKEN set" : "not set"}
          </p>
          <p>
            <span className="font-semibold">Azure TTS:</span>{" "}
            {voiceStatus.azureTts ? "key set" : "not set"}
          </p>
          <p>
            <span className="font-semibold">Live calls (AT):</span>{" "}
            {voiceStatus.canDial ? "ready to dial" : "not set"}
          </p>
          <p className="md:col-span-3 text-[var(--muted)]">{voiceStatus.note}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`btn ${mode === "booking" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setMode("booking")}
        >
          Booking call
        </button>
        <button
          type="button"
          className={`btn ${mode === "outreach" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setMode("outreach")}
        >
          Camp outreach
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-3 p-5">
          {mode === "booking" ? (
            <>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Patient (Synthea)</span>
                <select
                  className="input"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                >
                  <option value="">Anonymous caller</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.language.toUpperCase()} · {p.phone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Caller says</span>
                <textarea
                  className="input min-h-[100px]"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void sendChat()}
              >
                {busy ? "…" : "Send to agent"}
              </button>
            </>
          ) : (
            <>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">
                  Outreach queue (oldest first)
                </span>
                <select
                  className="input"
                  value={referralId}
                  onChange={(e) => setReferralId(e.target.value)}
                >
                  <option value="">Select referral</option>
                  {outreachQueue.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.patientName} · {r.condition} · {r.urgency} ·{" "}
                      {new Date(r.createdAt).toLocaleString()}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy || !referralId}
                  onClick={() => void startOutreach()}
                >
                  Simulate outreach script
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy || !referralId}
                  onClick={() => void dialLive()}
                >
                  Dial referral (live AT)
                </button>
              </div>
            </>
          )}
          {mode === "booking" && (
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy || !patientId}
              onClick={() => void dialLive()}
            >
              Dial this patient (live AT)
            </button>
          )}
          {ttsNote && (
            <p className="text-xs text-[var(--muted)]">TTS: {ttsNote}</p>
          )}
          {dialNote && (
            <p className="text-sm text-[var(--teal-deep)]">{dialNote}</p>
          )}
        </div>

        <div className="panel p-5">
          <h2 className="mb-3 text-xl">Live call</h2>
          {!turn && (
            <p className="text-sm text-[var(--muted)]">
              Agent replies appear here with offered times.
            </p>
          )}
          {turn && (
            <div className="space-y-3">
              <div className="space-y-2">
                {turn.transcript.map((line, i) => (
                  <div
                    key={`${line.at}-${i}`}
                    className={`rounded-xl px-3 py-2 text-sm ${
                      line.role === "agent"
                        ? "bg-[#f2faf8] text-[var(--teal-deep)]"
                        : "bg-[var(--paper-2)]"
                    }`}
                  >
                    <span className="text-xs font-semibold uppercase opacity-70">
                      {line.role}
                    </span>
                    <p className="whitespace-pre-wrap">{line.text}</p>
                  </div>
                ))}
              </div>

              {turn.offeredSlots && turn.offeredSlots.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold">Confirm a time</p>
                  {turn.offeredSlots.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      className="btn btn-primary w-full justify-between"
                      disabled={busy}
                      onClick={() => void confirm(i + 1)}
                    >
                      <span>
                        {i + 1}. {s.label} · {s.doctorName}
                      </span>
                      <span>{s.clinic}</span>
                    </button>
                  ))}
                </div>
              )}

              {turn.confirmed && (
                <p className="rounded-xl bg-[var(--mint)] px-3 py-2 text-sm text-[var(--teal-deep)]">
                  Saved to DB — booking {turn.confirmed.bookingId} / slot{" "}
                  {turn.confirmed.slotId}
                </p>
              )}

              <p className="text-xs text-[var(--muted)]">
                Tools: {turn.toolTrace.join(" · ")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
