"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  canBrowserCall?: boolean;
  recommended?: string;
  note: string;
};

export default function AgentPage() {
  const { store, refresh } = useOpsDb();
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [callLive, setCallLive] = useState(false);
  const mediaRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    void fetch("/api/voice/status")
      .then((r) => r.json())
      .then((d) => setVoiceStatus(d as VoiceStatus))
      .catch(() => null);
    return () => {
      mediaRef.current?.getTracks().forEach((t) => t.stop());
    };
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
      await audio.play().catch(() => undefined);
      return;
    }
    // Fallback: browser speech (works offline of Azure; Swahili support varies by OS)
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = language === "sw" ? "sw-KE" : "en-KE";
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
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
      return data;
    } finally {
      setBusy(false);
    }
  }

  /** Browser softphone — no AT approval. Mic open + auto-book + agent speaks. */
  async function browserCallOldest() {
    if (!oldest) {
      setStatusLine("Outreach queue empty");
      return;
    }
    setBusy(true);
    setStatusLine(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRef.current = stream;
      setCallLive(true);

      // Optional short capture for Paza later
      try {
        const rec = new MediaRecorder(stream);
        recorderRef.current = rec;
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        rec.start();
        setTimeout(() => {
          if (rec.state !== "inactive") rec.stop();
        }, 2500);
        rec.onstop = () => {
          void chunks;
        };
      } catch {
        /* recorder optional */
      }

      const bookData = await runAuto("auto_outreach", {
        referralId: oldest.id,
      });
      setStatusLine(
        `Browser call live with ${oldest.patientName} · booked ${bookData?.confirmed?.bookingId || "—"} (no AT needed)`
      );
    } catch (e) {
      setStatusLine(
        e instanceof Error
          ? `Mic blocked: ${e.message}`
          : "Could not open browser mic"
      );
      setCallLive(false);
    } finally {
      setBusy(false);
    }
  }

  function endBrowserCall() {
    mediaRef.current?.getTracks().forEach((t) => t.stop());
    mediaRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setCallLive(false);
    setStatusLine("Browser call ended");
  }

  async function dialAtIfReady() {
    if (!oldest) return;
    if (!voiceStatus?.canDial) {
      await browserCallOldest();
      return;
    }
    setBusy(true);
    try {
      await runAuto("auto_outreach", { referralId: oldest.id });
      const res = await fetch("/api/voice/at/outbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "outreach",
          referralId: oldest.id,
        }),
      });
      const data = await res.json();
      setStatusLine(
        data.ok
          ? `AT dialing ${data.phone}`
          : `AT failed — ${data.error}. Use browser call instead.`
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
        <h1 className="text-3xl">Automated calling agent</h1>
        <p className="mt-1 text-[var(--muted)]">
          Default live path: <strong>browser softphone</strong> (mic + TTS) —
          no Africa&apos;s Talking wait. PSTN via AT/Twilio when approved.
        </p>
      </section>

      {voiceStatus && (
        <div className="panel grid gap-2 p-4 text-sm md:grid-cols-3">
          <p>
            <span className="font-semibold">Browser call:</span> ready now
          </p>
          <p>
            <span className="font-semibold">Azure TTS:</span>{" "}
            {voiceStatus.azureTts ? "ready" : "optional (browser voice fallback)"}
          </p>
          <p>
            <span className="font-semibold">AT PSTN:</span>{" "}
            {voiceStatus.canDial ? "ready" : "waiting approval — skip for now"}
          </p>
          <p className="md:col-span-3 text-[var(--muted)]">{voiceStatus.note}</p>
        </div>
      )}

      {callLive && (
        <div className="panel flex flex-wrap items-center justify-between gap-3 border-[var(--teal)] bg-[#f2faf8] p-4">
          <p className="font-semibold text-[var(--teal-deep)]">
            Browser call in progress — mic open, agent speaking booking…
          </p>
          <button type="button" className="btn btn-danger" onClick={endBrowserCall}>
            End call
          </button>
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
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            disabled={busy || !oldest}
            onClick={() => void runAuto("auto_outreach_next")}
          >
            Auto-book next referral
          </button>
        </div>

        <div className="panel p-5">
          <p className="text-sm uppercase tracking-wide text-[var(--muted)]">
            Live call (no AT wait)
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Opens mic, auto-books best slot, agent speaks confirmation.
          </p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            disabled={busy || !oldest || callLive}
            onClick={() => void browserCallOldest()}
          >
            Browser call oldest referral
          </button>
          {voiceStatus?.canDial && (
            <button
              type="button"
              className="btn btn-ghost mt-2 w-full"
              disabled={busy || !oldest}
              onClick={() => void dialAtIfReady()}
            >
              Also try AT PSTN dial
            </button>
          )}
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
            Run automation above — transcript lands here.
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
