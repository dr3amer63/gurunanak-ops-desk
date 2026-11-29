import { runBookingTurn } from "@/lib/agent/booking-engine";
import { readStore, updateStore } from "@/lib/db/store";
import { formatWhen } from "@/lib/format";
import { getDigits, publicBaseUrl, say, xmlResponse } from "@/lib/voice/at";
import { saveVoiceSession } from "@/lib/voice/sessions";

export const runtime = "nodejs";

/** Inbound DTMF menu: 1 diabetes, 2 BP, 0 reception message */
export async function POST(req: Request) {
  const form = await req.formData();
  const digits = String(form.get("dtmfDigits") || form.get("digits") || "");
  const callerNumber = String(form.get("callerNumber") || "");
  const choice = digits[0];
  const base = publicBaseUrl(req);
  const store = readStore();

  if (choice === "0") {
    return new Response(
      xmlResponse(
        say(
          "Asante. Tafadhali subiri, au piga tena wakati wa kazi. Kwaheri."
        )
      ),
      { headers: { "Content-Type": "application/xml" } }
    );
  }

  const message =
    choice === "2"
      ? "Nataka kliniki ya presha"
      : "Nataka kliniki ya sukari";

  const turn = runBookingTurn({
    store,
    message,
    languageHint: "sw",
  });

  const sessionId = `voice-in-${Date.now()}`;
  const offeredSlotIds = turn.offeredSlots?.map((s) => s.id) || [];
  saveVoiceSession({
    id: sessionId,
    purpose: "booking",
    language: "sw",
    phone: callerNumber || "unknown",
    offeredSlotIds,
    createdAt: new Date().toISOString(),
  });

  const now = new Date().toISOString();
  updateStore((s) => ({
    ...s,
    callSessions: [
      {
        id: sessionId,
        direction: "inbound",
        purpose: "booking",
        language: "sw",
        transcript: [
          { role: "caller", text: `Inbound menu ${choice}`, at: now },
          { role: "agent", text: turn.reply, at: now },
        ],
        outcome: "answered",
        createdAt: now,
        updatedAt: now,
      },
      ...s.callSessions,
    ],
  }));

  if (offeredSlotIds.length === 0) {
    return new Response(
      xmlResponse(
        say("Samahani, hakuna nafasi kwa sasa. Tutakupigia baadaye. Kwaheri.")
      ),
      { headers: { "Content-Type": "application/xml" } }
    );
  }

  const slots = offeredSlotIds
    .map((id) => store.slots.find((s) => s.id === id))
    .filter(Boolean);
  const optionsText = slots
    .map(
      (s, i) =>
        `Nafasi ${i + 1}, ${formatWhen(s!.startsAt, "sw")}, ${s!.doctorName}.`
    )
    .join(" ");

  const prompt = `${optionsText} Bonyeza 1, 2 au 3 kisha hash.`;
  const xml = xmlResponse(
    getDigits({
      callbackUrl: `${base}/api/voice/at/digits?sessionId=${sessionId}`,
      prompt,
      numDigits: 1,
    })
  );

  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
