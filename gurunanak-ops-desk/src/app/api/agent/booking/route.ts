import { NextResponse } from "next/server";
import {
  confirmChoice,
  runBookingTurn,
  runOutreachTurn,
} from "@/lib/agent/booking-engine";
import { readStore, updateStore } from "@/lib/db/store";
import type { Language } from "@/lib/db/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json();
  const mode = body.mode as "chat" | "confirm" | "outreach";
  const store = readStore();

  if (mode === "outreach") {
    const turn = runOutreachTurn({ store, referralId: body.referralId });
    return NextResponse.json(turn);
  }

  if (mode === "confirm") {
    const turn = confirmChoice({
      store,
      choice: Number(body.choice),
      offeredSlotIds: body.offeredSlotIds || [],
      patientId: body.patientId,
      language: (body.language || "sw") as Language,
      priorTranscript: body.priorTranscript,
    });

    if (turn.confirmed?.slotId) {
      const now = new Date().toISOString();
      const updated = updateStore((s) => {
        const slot = s.slots.find((x) => x.id === turn.confirmed!.slotId);
        if (!slot || slot.taken) return s;
        const patient = body.patientId
          ? s.patients.find((p) => p.id === body.patientId)
          : undefined;
        const bookingId = `bk-${Date.now()}`;
        const callId = `call-${Date.now()}`;
        return {
          ...s,
          slots: s.slots.map((x) =>
            x.id === slot.id ? { ...x, taken: true, bookingId } : x
          ),
          bookings: [
            {
              id: bookingId,
              patientId: patient?.id || "unknown",
              patientName: patient?.name || "Caller",
              phone: patient?.phone || "",
              language: turn.language,
              channel: "agent",
              clinic: slot.clinic,
              specialty: slot.specialty,
              status: "confirmed",
              slotId: slot.id,
              callSessionId: callId,
              confirmedAt: now,
              createdAt: now,
              updatedAt: now,
            },
            ...s.bookings,
          ],
          callSessions: [
            {
              id: callId,
              direction: body.purpose === "outreach" ? "outbound" : "inbound",
              purpose: body.purpose === "outreach" ? "outreach" : "booking",
              patientId: patient?.id,
              language: turn.language,
              transcript: turn.transcript,
              outcome: "confirmed",
              bookingId,
              createdAt: now,
              updatedAt: now,
            },
            ...s.callSessions,
          ],
        };
      });
      turn.confirmed.bookingId = updated.bookings[0]?.id;
    }

    return NextResponse.json(turn);
  }

  const turn = runBookingTurn({
    store,
    message: body.message || "",
    patientId: body.patientId,
    languageHint: body.language,
  });
  return NextResponse.json(turn);
}
