import { readStore, updateStore } from "@/lib/db/store";
import { formatWhen } from "@/lib/format";
import { say, xmlResponse } from "@/lib/voice/at";
import { getVoiceSession } from "@/lib/voice/sessions";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("sessionId") || "";
  const form = await req.formData();
  const digits = String(form.get("dtmfDigits") || form.get("digits") || "");
  const choice = Number(digits[0] || "0");

  const session = getVoiceSession(sessionId);
  if (!session) {
    return new Response(
      xmlResponse(say("Samahani, simu haijatambulika. Kwaheri.")),
      { headers: { "Content-Type": "application/xml" } }
    );
  }

  const slotId = session.offeredSlotIds[choice - 1];
  const store = readStore();
  const slot = store.slots.find((s) => s.id === slotId);

  if (!slot || slot.taken || choice < 1) {
    const xml = xmlResponse(
      say(
        session.language === "sw"
          ? "Samahani, chaguo hilo halipatikani. Tutakupigia tena. Kwaheri."
          : "Sorry, that option is not available. We will call again. Goodbye."
      )
    );
    return new Response(xml, {
      headers: { "Content-Type": "application/xml" },
    });
  }

  const now = new Date().toISOString();
  const bookingId = `bk-${Date.now()}`;
  const patient = session.patientId
    ? store.patients.find((p) => p.id === session.patientId)
    : undefined;

  updateStore((s) => {
    let next = {
      ...s,
      slots: s.slots.map((x) =>
        x.id === slot.id ? { ...x, taken: true, bookingId } : x
      ),
      bookings: [
        {
          id: bookingId,
          patientId: patient?.id || session.patientId || "unknown",
          patientName: patient?.name || "Voice caller",
          phone: session.phone,
          language: session.language,
          channel: "agent" as const,
          clinic: slot.clinic,
          specialty: slot.specialty,
          status: "confirmed" as const,
          slotId: slot.id,
          callSessionId: sessionId,
          confirmedAt: now,
          createdAt: now,
          updatedAt: now,
        },
        ...s.bookings,
      ],
      callSessions: s.callSessions.map((c) =>
        c.id === sessionId
          ? {
              ...c,
              outcome: "confirmed",
              bookingId,
              transcript: [
                ...c.transcript,
                {
                  role: "caller" as const,
                  text: `DTMF ${choice}`,
                  at: now,
                },
                {
                  role: "agent" as const,
                  text: `Confirmed ${slot.clinic} ${formatWhen(slot.startsAt, session.language)}`,
                  at: now,
                },
              ],
              updatedAt: now,
            }
          : c
      ),
    };

    if (session.referralId) {
      next = {
        ...next,
        outreachFeedback: [
          {
            id: `of-${Date.now()}`,
            referralId: session.referralId,
            callSessionId: sessionId,
            outcome: "booked",
            notes: "Confirmed on live voice call",
            createdAt: now,
          },
          ...next.outreachFeedback,
        ],
        referrals: next.referrals.map((r) =>
          r.id === session.referralId
            ? {
                ...r,
                status: "booked" as const,
                lastOutcome: "Booked on voice call",
                lastOutreachAt: now,
                appointmentAt: slot.startsAt,
                updatedAt: now,
              }
            : r
        ),
      };
    }

    return next;
  });

  const when = formatWhen(slot.startsAt, session.language);
  const bye =
    session.language === "sw"
      ? `Sawa, miadi yako katika ${slot.clinic} ni ${when}. Tutakutumia SMS. Asante. Kwaheri.`
      : `Confirmed. Your ${slot.clinic} visit is ${when}. We will SMS you. Thank you. Goodbye.`;

  return new Response(xmlResponse(say(bye, session.language)), {
    headers: { "Content-Type": "application/xml" },
  });
}
