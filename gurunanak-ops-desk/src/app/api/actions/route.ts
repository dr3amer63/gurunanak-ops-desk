import { NextResponse } from "next/server";
import { getFreeSlots } from "@/lib/db/slots";
import { readStore, updateStore, writeStore } from "@/lib/db/store";
import type {
  Booking,
  CallSession,
  OutreachFeedback,
  OutreachOutcome,
  Specialty,
  Visit,
} from "@/lib/db/types";
import { applyHospitalEvent } from "@/lib/journey/reducer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json();
  const action = body.action as string;

  try {
    switch (action) {
      case "get_free_slots": {
        const store = readStore();
        const slots = getFreeSlots({
          slots: store.slots,
          clinic: body.clinic,
          specialty: body.specialty as Specialty | undefined,
          dayIso: body.dayIso,
        });
        return NextResponse.json({ slots: slots.slice(0, 12) });
      }

      case "confirm_booking": {
        const store = updateStore((s) => {
          const slot = s.slots.find((x) => x.id === body.slotId);
          if (!slot || slot.taken) throw new Error("Slot unavailable");
          const now = new Date().toISOString();
          let booking: Booking | undefined;
          if (body.bookingId) {
            booking = s.bookings.find((b) => b.id === body.bookingId);
          }
          if (!booking && body.patientId) {
            const patient = s.patients.find((p) => p.id === body.patientId);
            if (!patient) throw new Error("Patient not found");
            booking = {
              id: `bk-${Date.now()}`,
              patientId: patient.id,
              patientName: patient.name,
              phone: patient.phone,
              language: patient.language,
              channel: "agent",
              clinic: slot.clinic,
              specialty: slot.specialty,
              status: "new",
              createdAt: now,
              updatedAt: now,
            };
            s.bookings = [booking, ...s.bookings];
          }
          if (!booking) throw new Error("bookingId or patientId required");

          const call: CallSession = {
            id: body.callSessionId || `call-${Date.now()}`,
            direction: "inbound",
            purpose: "booking",
            patientId: booking.patientId,
            language: booking.language,
            transcript: body.transcript || [],
            outcome: "confirmed",
            bookingId: booking.id,
            createdAt: now,
            updatedAt: now,
          };

          return {
            ...s,
            slots: s.slots.map((x) =>
              x.id === slot.id
                ? { ...x, taken: true, bookingId: booking!.id }
                : x
            ),
            bookings: s.bookings.map((b) =>
              b.id === booking!.id
                ? {
                    ...b,
                    status: "confirmed",
                    slotId: slot.id,
                    callSessionId: call.id,
                    confirmedAt: now,
                    updatedAt: now,
                  }
                : b
            ),
            callSessions: [call, ...s.callSessions],
          };
        });
        return NextResponse.json({
          booking: store.bookings.find((b) => b.slotId === body.slotId),
          slot: store.slots.find((s) => s.id === body.slotId),
        });
      }

      case "check_in": {
        const store = readStore();
        const patient = store.patients.find((p) => p.id === body.patientId);
        if (!patient) throw new Error("Patient not found");
        const now = new Date().toISOString();
        const visit: Visit = {
          id: `vis-${Date.now()}`,
          patientId: patient.id,
          patientName: patient.name,
          bookingId: body.bookingId,
          stage: "waiting_clinician",
          stageEnteredAt: now,
          createdAt: now,
        };
        let next = {
          ...store,
          visits: [visit, ...store.visits],
        };
        next = applyHospitalEvent(next, {
          visitId: visit.id,
          type: "reception.checked_in",
          payload: { source: body.source || "reception" },
        });
        writeStore(next);
        return NextResponse.json({
          visit: next.visits.find((v) => v.id === visit.id),
          queue: next.queueSnapshots.find((q) => q.visitId === visit.id),
          brief: next.visitBriefs.find((b) => b.visitId === visit.id),
        });
      }

      case "save_outreach_feedback": {
        const store = updateStore((s) => {
          const referral = s.referrals.find((r) => r.id === body.referralId);
          if (!referral) throw new Error("Referral not found");
          const now = new Date().toISOString();
          const outcome = body.outcome as OutreachOutcome;
          const feedback: OutreachFeedback = {
            id: `of-${Date.now()}`,
            referralId: referral.id,
            callSessionId: body.callSessionId,
            outcome,
            notes: body.notes || "",
            createdAt: now,
          };
          const status =
            outcome === "booked"
              ? "booked"
              : outcome === "reached" || outcome === "callback"
                ? "contacted"
                : outcome === "refused"
                  ? "closed"
                  : referral.status;

          const call: CallSession = {
            id: body.callSessionId || `call-${Date.now()}`,
            direction: "outbound",
            purpose: "outreach",
            patientId: referral.patientId,
            referralId: referral.id,
            language: referral.language,
            transcript: body.transcript || [],
            outcome,
            createdAt: now,
            updatedAt: now,
          };

          return {
            ...s,
            outreachFeedback: [feedback, ...s.outreachFeedback],
            callSessions: [call, ...s.callSessions],
            referrals: s.referrals.map((r) =>
              r.id === referral.id
                ? {
                    ...r,
                    status,
                    lastOutcome: body.notes || outcome,
                    lastOutreachAt: now,
                    updatedAt: now,
                    appointmentAt:
                      outcome === "booked"
                        ? body.appointmentAt || r.appointmentAt
                        : r.appointmentAt,
                  }
                : r
            ),
          };
        });
        return NextResponse.json({
          referral: store.referrals.find((r) => r.id === body.referralId),
          feedback: store.outreachFeedback[0],
        });
      }

      case "list_outreach_queue": {
        const store = readStore();
        const queue = store.referrals
          .filter((r) => ["referred", "contacted", "missed"].includes(r.status))
          .sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        return NextResponse.json({ queue });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Action failed" },
      { status: 400 }
    );
  }
}
