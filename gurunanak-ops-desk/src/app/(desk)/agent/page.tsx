"use client";

import { useEffect, useMemo, useState } from "react";
import { useOpsDb } from "@/lib/db/client";

type Turn = {
  reply: string;
  language: "en" | "sw";
  transcript: { role: "agent" | "caller"; text: string; at: string }[];
  confirmed?: { bookingId?: string; slotId: string };
  toolTrace: string[];
  referralId?: string;
  processed?: number;
};

type VoiceStatus = {
  paza: boolean;
  azureTts: boolean;
  africastalking: boolean;
  canDial: boolean;
  note: string;
};

export default function AgentPage() {
  const { store, refresh } = useOpsDb();
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [statusLine, setStatusLine] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/voice/status")
      .then((r) => r.json())
      .then((d) => setVoiceStatus(d as VoiceStatus))
      .catch(() => null);
  }, []);

  const oldest = useMemo(() => {
    if (!store) return null;
    return (
      store.referrals
        .filter((r) => ["referred", "contacted", "missed"].includes(r.status))
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )[0] || null
    );
  }, [store]);

  const openInbox = store?.bookings.filter((b) =>
    ["new", "callback", "propose_new"].includes(b.status)
  ).length;

  async function speak(text: string, language: "en" | "sw") {
    const res = await fetch("/api/tts/azure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    });
    const data = await res.json();
    if (data.ok) {
      const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
      void audio.play();
    }
  }

  async function runAuto(mode: string, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setStatusLine(null);
    try {
      const res = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, ...extra }),
      });
      const data = (await res.json()) as Turn;
      setTurn(data);
      if (data.reply) await speak(data.reply, data.language || "sw");
      setStatusLine(
        data.confirmed
          ? `Auto-booked → DB ${data.confirmed.bookingId}`
          : data.reply || "Done"
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function dialOldestReferral() {
    if (!oldest) {
      setStatusLine("Outreach queue empty");
      return;
    }
    setBusy(true);
    setStatusLine(null);
    try {
      const bookRes = await fetch("/api/agent/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "auto_outreach",
          referralId: oldest.id,
        }),
      });
      const bookData = (await bookRes.json()) as Turn;
      setTurn(bookData);
      if (bookData.reply) await speak(bookData.reply, bookData.language || "sw");

      const res = await fetch("/api/voice/at/outbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "outreach",
          referralId: oldest.id,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setStatusLine(
          `Booked in DB. Live dial blocked: ${data.error || data.hint || "set AT keys — see AT_SETUP.md"}`
        );
      } else {
        setStatusLine(`Live dialing ${data.phone} · session ${data.sessionId}`);
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  if (!store) return <p className="text-[var(--muted)]">Loading…</p>;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl">Automated calling agent</h1>
        <p className="mt-1 text-[var(--muted)]">
          No staff confirm buttons. Agent picks the best doctor slot from rules,
          writes the booking to the DB, and dials when Africa&apos;s Talking is
          configured.
        </p>
      </section>

      {voiceStatus && (
        <div className="panel grid gap-2 p-4 text-sm md:grid-cols-3">
          <p>
            <span className="font-semibold">Paza:</span>{" "}
            {voiceStatus.paza ? "ready" : "HF_TOKEN missing"}
          </p>
          <p>
            <span className="font-semibold">Azure TTS:</span>{" "}
            {voiceStatus.azureTts ? "ready" : "AZURE_SPEECH_KEY missing"}
          </p>
          <p>
            <span className="font-semibold">Africa&apos;s Talking:</span>{" "}
            {voiceStatus.canDial ? "ready to dial" : "AT keys missing"}
          </p>
          <p className="md:col-span-3 text-[var(--muted)]">{voiceStatus.note}</p>
          <p className="md:col-span-3 text-xs text-[var(--muted)]">
            Setup checklist: see <code>AT_SETUP.md</code>
          </p>
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="panel p-5">
          <p className="text-sm uppercase tracking-wide text-[var(--muted)]">
            Open inbox
          </p>
          <p className="brand-font mt-1 text-3xl text-[var(--teal-deep)]">
            {openInbox ?? 0}
          </p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            disabled={busy || !openInbox}
            onClick={() => void runAuto("auto_inbox")}
          >
            Auto-book all open requests
          </button>
        </div>

        <div className="panel p-5">
          <p className="text-sm uppercase tracking-wide text-[var(--muted)]">
            Next camp referral
          </p>
          <p className="mt-1 font-semibold">
            {oldest
              ? `${oldest.patientName} · ${oldest.condition}`
              : "Queue empty"}
          </p>
          <p className="text-xs text-[var(--muted)]">
            {oldest
              ? `Oldest waiting · ${new Date(oldest.createdAt).toLocaleString()}`
              : "—"}
          </p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            disabled={busy || !oldest}
            onClick={() =>
              void runAuto("auto_outreach_next")
            }
          >
            Auto-book next referral
          </button>
        </div>

        <div className="panel p-5">
          <p className="text-sm uppercase tracking-wide text-[var(--muted)]">
            Live phone
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Places a real AT call that announces the auto-booked time (no keypad
            confirm).
          </p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            disabled={busy || !oldest}
            onClick={() => void dialOldestReferral()}
          >
            Auto-book + dial oldest referral
          </button>
        </div>
      </section>

      {statusLine && (
        <p className="rounded-xl bg-[var(--mint)] px-4 py-3 text-sm text-[var(--teal-deep)]">
          {statusLine}
        </p>
      )}

      <section className="panel p-5">
        <h2 className="mb-3 text-xl">Last agent activity</h2>
        {!turn && (
          <p className="text-sm text-[var(--muted)]">
            Run an automation above — transcript and DB write show here.
          </p>
        )}
        {turn && (
          <div className="space-y-3">
            {turn.transcript?.map((line, i) => (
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
            {turn.confirmed && (
              <p className="text-sm text-[var(--teal-deep)]">
                Saved booking {turn.confirmed.bookingId} / slot{" "}
                {turn.confirmed.slotId}
              </p>
            )}
            <p className="text-xs text-[var(--muted)]">
              Tools: {(turn.toolTrace || []).join(" · ")}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
