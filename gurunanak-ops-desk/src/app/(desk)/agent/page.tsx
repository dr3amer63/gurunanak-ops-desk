"use client";

import { useMemo, useRef, useState } from "react";
import { useOpsDb } from "@/lib/db/client";

type Turn = {
  reply: string;
  language: "en" | "sw";
  transcript: { role: "agent" | "caller"; text: string; at: string }[];
  confirmed?: { bookingId?: string; slotId: string };
  toolTrace: string[];
  coordinator?: string;
};

function recordChunk(stream: MediaStream, ms: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const chunks: BlobPart[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => reject(new Error("record failed"));
    rec.onstop = () =>
      resolve(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    rec.start();
    setTimeout(() => {
      if (rec.state !== "inactive") rec.stop();
    }, ms);
  });
}

export default function AgentPage() {
  const { store, refresh } = useOpsDb();
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [live, setLive] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const mediaRef = useRef<MediaStream | null>(null);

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

  const openInbox =
    store?.bookings.filter((b) =>
      ["new", "callback", "propose_new"].includes(b.status)
    ).length ?? 0;

  async function speak(text: string, language: "en" | "sw") {
    const res = await fetch("/api/tts/azure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    });
    const data = await res.json();
    if (data.ok) {
      await new Audio(`data:${data.mimeType};base64,${data.audioBase64}`)
        .play()
        .catch(() => undefined);
      return;
    }
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = language === "sw" ? "sw-KE" : "en-KE";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  }

  async function book(mode: string, extra: Record<string, unknown> = {}) {
    const res = await fetch("/api/agent/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, ...extra }),
    });
    const data = (await res.json()) as Turn;
    setTurn(data);
    if (data.reply) await speak(data.reply, data.language || "sw");
    await refresh();
    return data;
  }

  /** Mic → Paza → coordinate → book → Azure speak */
  async function runCall() {
    if (!oldest) return;
    setBusy(true);
    setHeard(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRef.current = stream;
      setLive(true);

      const blob = await recordChunk(stream, 4000);
      const form = new FormData();
      form.append("audio", blob, "caller.webm");

      let spokenText = "";
      const asr = await fetch("/api/asr/paza", { method: "POST", body: form });
      const asrData = await asr.json();
      if (asrData.ok && asrData.transcript) {
        spokenText = String(asrData.transcript);
        setHeard(spokenText);
      } else {
        setHeard(asrData.message || asrData.error || "Paza: no transcript");
      }

      await book("auto_outreach", {
        referralId: oldest.id,
        spokenText: spokenText || undefined,
      });
    } catch {
      await book("auto_outreach_next");
    } finally {
      setBusy(false);
    }
  }

  function endCall() {
    mediaRef.current?.getTracks().forEach((t) => t.stop());
    mediaRef.current = null;
    setLive(false);
  }

  if (!store) return <p className="text-[var(--muted)]">…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl">Agent</h1>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="panel p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Inbox</p>
          <p className="brand-font text-3xl text-[var(--teal-deep)]">{openInbox}</p>
          <button
            type="button"
            className="btn btn-primary mt-3 w-full"
            disabled={busy || !openInbox}
            onClick={() => void book("auto_inbox")}
          >
            Book inbox
          </button>
        </div>

        <div className="panel p-4 md:col-span-2">
          <p className="text-xs uppercase text-[var(--muted)]">Next referral</p>
          <p className="mt-1 font-semibold">
            {oldest ? `${oldest.patientName} · ${oldest.condition}` : "—"}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Call + book: listen 4s (Paza) → book → speak (Azure)
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !oldest || live}
              onClick={() => void runCall()}
            >
              {busy ? "…" : "Call + book"}
            </button>
            {live && (
              <button type="button" className="btn btn-danger" onClick={endCall}>
                End
              </button>
            )}
          </div>
          {heard && (
            <p className="mt-2 text-sm text-[var(--teal-deep)]">
              Paza heard: {heard}
            </p>
          )}
        </div>
      </div>

      {turn && (
        <div className="panel space-y-2 p-4">
          {turn.transcript?.map((line, i) => (
            <p key={i} className="text-sm">
              <span className="font-semibold opacity-60">{line.role}: </span>
              {line.text}
            </p>
          ))}
          {turn.confirmed && (
            <p className="text-sm text-[var(--teal-deep)]">
              DB · {turn.confirmed.bookingId}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
