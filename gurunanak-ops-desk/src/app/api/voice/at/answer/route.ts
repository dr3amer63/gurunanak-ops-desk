import { autoBook, autoBookOutreach } from "@/lib/agent/booking-engine";
import { readStore, updateStore } from "@/lib/db/store";
import { formatWhen } from "@/lib/format";
import { publicBaseUrl, say, xmlResponse } from "@/lib/voice/at";
import {
  findVoiceSessionByPhone,
  getVoiceSession,
  saveVoiceSession,
} from "@/lib/voice/sessions";

export const runtime = "nodejs";

function formValue(data: FormData, key: string) {
  const v = data.get(key);
  return typeof v === "string" ? v : "";
}

/**
 * Africa's Talking answer callback — fully automated.
 * Best slot is booked immediately; patient is told the time (no keypad / staff buttons).
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let sessionId = url.searchParams.get("sessionId") || "";
  const form = await req.formData().catch(() => null);
  const callerNumber = form ? formValue(form, "callerNumber") : "";
  const destinationNumber = form
    ? formValue(form, "destinationNumber")
    : "";
  const clientRequestId = form ? formValue(form, "clientRequestId") : "";
  const direction = form ? formValue(form, "direction") : "";

  if (!sessionId && clientRequestId) sessionId = clientRequestId;

  let session = sessionId ? getVoiceSession(sessionId) : undefined;
  if (!session && (callerNumber || destinationNumber)) {
    session =
      findVoiceSessionByPhone(callerNumber) ||
      findVoiceSessionByPhone(destinationNumber);
    if (session) sessionId = session.id;
  }

  const store = readStore();
  const now = new Date().toISOString();
  const isInbound =
    direction.toLowerCase().includes("inbound") ||
    (!session && Boolean(callerNumber));

  // Build / refresh automated booking
  let turn;
  if (session?.referralId) {
    turn = autoBookOutreach({ store, referralId: session.referralId });
  } else if (session?.patientId) {
    turn = autoBook({
      store,
      patientId: session.patientId,
      languageHint: session.language,
    });
  } else {
    // Inbound unknown caller — book general/diabetes by default rules
    turn = autoBook({
      store,
      languageHint: "sw",
      message: "Nataka miadi",
      specialty: "general",
    });
    sessionId = sessionId || `voice-in-${Date.now()}`;
    saveVoiceSession({
      id: sessionId,
      purpose: "booking",
      language: "sw",
      phone: callerNumber || "unknown",
      offeredSlotIds: turn.confirmed?.slotId ? [turn.confirmed.slotId] : [],
      createdAt: now,
    });
  }

  const lang = turn.language;
  let spoken = turn.reply;

  if (turn.confirmed?.slotId) {
    const slot = store.slots.find((s) => s.id === turn.confirmed!.slotId);
    const bookingId = `bk-${Date.now()}`;
    const when = slot ? formatWhen(slot.startsAt, lang) : "";

    updateStore((s) => {
      const liveSlot = s.slots.find((x) => x.id === turn.confirmed!.slotId);
      if (!liveSlot || liveSlot.taken) return s;
      const patient = session?.patientId
        ? s.patients.find((p) => p.id === session!.patientId)
        : undefined;

      let next = {
        ...s,
        slots: s.slots.map((x) =>
          x.id === liveSlot.id ? { ...x, taken: true, bookingId } : x
        ),
        bookings: [
          {
            id: bookingId,
            patientId: patient?.id || session?.patientId || "voice-caller",
            patientName: patient?.name || "Voice caller",
            phone: session?.phone || callerNumber || "",
            language: lang,
            channel: "agent" as const,
            clinic: liveSlot.clinic,
            specialty: liveSlot.specialty,
            status: "confirmed" as const,
            slotId: liveSlot.id,
            callSessionId: sessionId,
            confirmedAt: now,
            createdAt: now,
            updatedAt: now,
          },
          ...s.bookings,
        ],
        callSessions: [
          {
            id: sessionId || `call-${Date.now()}`,
            direction: (isInbound ? "inbound" : "outbound") as
              | "inbound"
              | "outbound",
            purpose: (session?.purpose || "booking") as "booking" | "outreach",
            patientId: patient?.id,
            referralId: session?.referralId,
            language: lang,
            transcript: [
              { role: "agent" as const, text: spoken, at: now },
            ],
            outcome: "confirmed",
            bookingId,
            createdAt: now,
            updatedAt: now,
          },
          ...s.callSessions.filter((c) => c.id !== sessionId),
        ],
      };

      if (session?.referralId) {
        next = {
          ...next,
          outreachFeedback: [
            {
              id: `of-${Date.now()}`,
              referralId: session.referralId,
              callSessionId: sessionId,
              outcome: "booked",
              notes: "Auto-booked on live voice answer",
              createdAt: now,
            },
            ...next.outreachFeedback,
          ],
          referrals: next.referrals.map((r) =>
            r.id === session!.referralId
              ? {
                  ...r,
                  status: "booked" as const,
                  lastOutcome: spoken,
                  lastOutreachAt: now,
                  appointmentAt: liveSlot.startsAt,
                  updatedAt: now,
                }
              : r
          ),
        };
      }

      return next;
    });

    spoken =
      lang === "sw"
        ? `Habari, hii ni Guru Nanak. Miadi yako imethibitishwa kiotomatiki ${when}. Tutakutumia SMS. Asante, kwaheri.`
        : `Hello, this is Guru Nanak. Your visit is auto-confirmed for ${when}. SMS follows. Thank you, goodbye.`;
  } else {
    spoken =
      lang === "sw"
        ? "Samahani, hakuna nafasi sasa. Tutakupigia tena. Kwaheri."
        : "Sorry, no slots available right now. We will call again. Goodbye.";
  }

  // Keep base URL referenced so AT dashboards can verify webhook host
  void publicBaseUrl(req);
  void destinationNumber;

  return new Response(xmlResponse(say(spoken, lang)), {
    headers: { "Content-Type": "application/xml" },
  });
}
