import { NextResponse } from "next/server";
import { autoBook, autoBookOutreach } from "@/lib/agent/booking-engine";
import { readStore, updateStore } from "@/lib/db/store";
import {
  atConfigured,
  placeOutboundCall,
  publicBaseUrl,
  speechConfigured,
} from "@/lib/voice/at";
import { saveVoiceSession } from "@/lib/voice/sessions";

export const runtime = "nodejs";

/**
 * Place outbound call. Slot is chosen automatically; answer webhook announces it.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const cfg = speechConfigured();

  if (!atConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "Africa's Talking not configured",
        status: cfg,
        hint: "See AT_SETUP.md — set AT_USERNAME, AT_API_KEY, AT_VOICE_NUMBER, APP_BASE_URL",
      },
      { status: 400 }
    );
  }

  const store = readStore();
  const referralId = body.referralId as string | undefined;
  const patientId = body.patientId as string | undefined;
  const purpose = (body.purpose as "outreach" | "booking") || "outreach";

  let phone = body.phone as string | undefined;
  let language: "en" | "sw" = "sw";
  let offeredSlotIds: string[] = [];
  let resolvedPatientId = patientId;
  const resolvedReferralId = referralId;

  if (referralId) {
    const referral = store.referrals.find((r) => r.id === referralId);
    if (!referral) {
      return NextResponse.json({ error: "Referral not found" }, { status: 404 });
    }
    phone = referral.phone;
    language = referral.language;
    resolvedPatientId = referral.patientId;
    const turn = autoBookOutreach({ store, referralId });
    offeredSlotIds = turn.confirmed?.slotId
      ? [turn.confirmed.slotId]
      : turn.offeredSlots?.map((s) => s.id) || [];
  } else if (patientId) {
    const patient = store.patients.find((p) => p.id === patientId);
    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }
    phone = patient.phone;
    language = patient.language;
    const turn = autoBook({
      store,
      patientId,
      languageHint: language,
    });
    offeredSlotIds = turn.confirmed?.slotId ? [turn.confirmed.slotId] : [];
  }

  if (!phone) {
    return NextResponse.json({ error: "phone required" }, { status: 400 });
  }

  const sessionId = `voice-${Date.now()}`;
  saveVoiceSession({
    id: sessionId,
    purpose,
    patientId: resolvedPatientId,
    referralId: resolvedReferralId,
    language,
    phone,
    offeredSlotIds,
    createdAt: new Date().toISOString(),
  });

  const now = new Date().toISOString();
  updateStore((s) => ({
    ...s,
    callSessions: [
      {
        id: sessionId,
        direction: "outbound",
        purpose,
        patientId: resolvedPatientId,
        referralId: resolvedReferralId,
        language,
        transcript: [
          {
            role: "agent",
            text: `Dialing ${phone} (auto-book session)…`,
            at: now,
          },
        ],
        outcome: "dialing",
        createdAt: now,
        updatedAt: now,
      },
      ...s.callSessions,
    ],
  }));

  const base = publicBaseUrl(req);
  try {
    const result = await placeOutboundCall({
      to: phone,
      clientRequestId: sessionId,
      answerUrl: `${base}/api/voice/at/answer?sessionId=${sessionId}`,
    });

    return NextResponse.json({
      ok: true,
      sessionId,
      phone,
      offeredSlotIds,
      at: result,
      answerUrl: `${base}/api/voice/at/answer?sessionId=${sessionId}`,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        sessionId,
        error: e instanceof Error ? e.message : "Dial failed",
      },
      { status: 502 }
    );
  }
}
