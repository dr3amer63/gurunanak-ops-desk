import { NextResponse } from "next/server";
import { autoBook, autoBookOutreach } from "@/lib/agent/booking-engine";
import { coordinateBooking } from "@/lib/agent/coordinate";
import { readStore, updateStore } from "@/lib/db/store";
import type { Language, OpsStore } from "@/lib/db/types";

export const runtime = "nodejs";

function applyConfirmedBooking(
  s: OpsStore,
  opts: {
    slotId: string;
    patientId?: string;
    language: Language;
    purpose: "booking" | "outreach";
    transcript: { role: "agent" | "caller"; text: string; at: string }[];
    referralId?: string;
    reply: string;
  }
): OpsStore {
  const now = new Date().toISOString();
  const slot = s.slots.find((x) => x.id === opts.slotId);
  if (!slot || slot.taken) return s;

  const patient = opts.patientId
    ? s.patients.find((p) => p.id === opts.patientId)
    : undefined;
  const bookingId = `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  let next: OpsStore = {
    ...s,
    slots: s.slots.map((x) =>
      x.id === slot.id ? { ...x, taken: true, bookingId } : x
    ),
    bookings: [
      {
        id: bookingId,
        patientId: patient?.id || opts.patientId || "unknown",
        patientName: patient?.name || "Caller",
        phone: patient?.phone || "",
        language: opts.language,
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
        direction: opts.purpose === "outreach" ? "outbound" : "inbound",
        purpose: opts.purpose,
        patientId: patient?.id,
        referralId: opts.referralId,
        language: opts.language,
        transcript: opts.transcript,
        outcome: "confirmed",
        bookingId,
        createdAt: now,
        updatedAt: now,
      },
      ...s.callSessions,
    ],
  };

  if (opts.referralId) {
    next = {
      ...next,
      outreachFeedback: [
        {
          id: `of-${Date.now()}`,
          referralId: opts.referralId,
          callSessionId: callId,
          outcome: "booked",
          notes: "Auto-booked by agent (best slot)",
          createdAt: now,
        },
        ...next.outreachFeedback,
      ],
      referrals: next.referrals.map((r) =>
        r.id === opts.referralId
          ? {
              ...r,
              status: "booked",
              lastOutcome: opts.reply,
              lastOutreachAt: now,
              appointmentAt: slot.startsAt,
              updatedAt: now,
            }
          : r
      ),
    };
  }

  return next;
}

export async function POST(req: Request) {
  const body = await req.json();
  const mode = body.mode as
    | "auto"
    | "auto_outreach"
    | "auto_outreach_next"
    | "auto_inbox";

  if (mode === "auto_outreach_next") {
    const store = readStore();
    const nextRef = store.referrals
      .filter((r) => ["referred", "contacted", "missed"].includes(r.status))
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )[0];
    if (!nextRef) {
      return NextResponse.json({
        reply: "Outreach queue empty",
        language: "en",
        transcript: [],
        toolTrace: ["queue_empty"],
      });
    }
    const turn = autoBookOutreach({ store, referralId: nextRef.id });
    if (turn.confirmed?.slotId) {
      const updated = updateStore((s) =>
        applyConfirmedBooking(s, {
          slotId: turn.confirmed!.slotId,
          patientId: nextRef.patientId,
          language: turn.language,
          purpose: "outreach",
          transcript: turn.transcript,
          referralId: nextRef.id,
          reply: turn.reply,
        })
      );
      turn.confirmed.bookingId = updated.bookings[0]?.id;
    }
    return NextResponse.json({ ...turn, referralId: nextRef.id });
  }

  if (mode === "auto_inbox") {
    const results: { inboxId: string; bookingId?: string; slotId?: string }[] =
      [];
    updateStore((initial) => {
      let working = initial;
      const open = working.bookings.filter((b) =>
        ["new", "callback", "propose_new"].includes(b.status)
      );
      for (const b of open.slice(0, 10)) {
        const turn = autoBook({
          store: working,
          patientId: b.patientId,
          languageHint: b.language,
          specialty: b.specialty,
          message: b.preferredDay || b.clinic,
        });
        if (!turn.confirmed?.slotId) continue;
        working = applyConfirmedBooking(working, {
          slotId: turn.confirmed.slotId,
          patientId: b.patientId,
          language: turn.language,
          purpose: "booking",
          transcript: turn.transcript,
          reply: turn.reply,
        });
        working = {
          ...working,
          bookings: working.bookings.map((row) =>
            row.id === b.id
              ? {
                  ...row,
                  status: "closed",
                  updatedAt: new Date().toISOString(),
                }
              : row
          ),
        };
        results.push({
          inboxId: b.id,
          bookingId: working.bookings[0]?.id,
          slotId: turn.confirmed.slotId,
        });
      }
      return working;
    });

    return NextResponse.json({
      processed: results.length,
      results,
      reply: `Auto-booked ${results.length} inbox requests`,
      language: "en",
      transcript: [],
      toolTrace: [`auto_inbox:${results.length}`],
      confirmed:
        results[0]?.slotId && results[0]?.bookingId
          ? { slotId: results[0].slotId, bookingId: results[0].bookingId }
          : undefined,
    });
  }

  if (mode === "auto_outreach") {
    const store = readStore();
    const referral = store.referrals.find((r) => r.id === body.referralId);
    const turn = body.spokenText
      ? await coordinateBooking({
          store,
          spokenText: body.spokenText,
          referralId: body.referralId,
          patientId: referral?.patientId,
          languageHint: referral?.language,
        })
      : autoBookOutreach({ store, referralId: body.referralId });

    if (turn.confirmed?.slotId) {
      const updated = updateStore((s) =>
        applyConfirmedBooking(s, {
          slotId: turn.confirmed!.slotId,
          patientId: referral?.patientId,
          language: turn.language,
          purpose: "outreach",
          transcript: [
            ...(body.spokenText
              ? [
                  {
                    role: "caller" as const,
                    text: String(body.spokenText),
                    at: new Date().toISOString(),
                  },
                ]
              : []),
            ...turn.transcript,
          ],
          referralId: body.referralId,
          reply: turn.reply,
        })
      );
      turn.confirmed.bookingId = updated.bookings[0]?.id;
    }
    return NextResponse.json(turn);
  }

  const store = readStore();
  const turn = await coordinateBooking({
    store,
    spokenText: body.spokenText || body.message || "",
    patientId: body.patientId,
    languageHint: body.language,
  });

  if (turn.confirmed?.slotId) {
    const updated = updateStore((s) =>
      applyConfirmedBooking(s, {
        slotId: turn.confirmed!.slotId,
        patientId: body.patientId,
        language: turn.language,
        purpose: "booking",
        transcript: [
          ...(body.spokenText
            ? [
                {
                  role: "caller" as const,
                  text: String(body.spokenText),
                  at: new Date().toISOString(),
                },
              ]
            : []),
          ...turn.transcript,
        ],
        reply: turn.reply,
      })
    );
    turn.confirmed.bookingId = updated.bookings[0]?.id;
  }

  return NextResponse.json(turn);
}
