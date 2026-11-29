import { readStore, updateStore } from "@/lib/db/store";
import { formatWhen } from "@/lib/format";
import { getDigits, publicBaseUrl, say, xmlResponse } from "@/lib/voice/at";
import {
  findVoiceSessionByPhone,
  getVoiceSession,
} from "@/lib/voice/sessions";

export const runtime = "nodejs";

function formValue(data: FormData, key: string) {
  const v = data.get(key);
  return typeof v === "string" ? v : "";
}

/**
 * Africa's Talking answer / active callback.
 * Plays Kiswahili (or EN) prompt and gathers DTMF 1–3 to confirm a slot.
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
  const base = publicBaseUrl(req);
  const callbackUrl = `${base}/api/voice/at/digits?sessionId=${encodeURIComponent(sessionId || "unknown")}`;

  // Inbound with no session: start a generic booking gather
  if (!session) {
    const isInbound = direction.toLowerCase().includes("inbound") || !direction;
    const prompt = isInbound
      ? "Karibu Guru Nanak. Kwa kliniki ya sukari bonyeza 1. Kwa presha bonyeza 2. Kwa mapokezi bonyeza 0."
      : "Habari kutoka Guru Nanak. Tafadhali subiri.";
    const xml = xmlResponse(
      getDigits({
        callbackUrl: `${base}/api/voice/at/inbound-menu`,
        prompt,
        numDigits: 1,
      })
    );
    return new Response(xml, {
      headers: { "Content-Type": "application/xml" },
    });
  }

  const slots = session.offeredSlotIds
    .map((id) => store.slots.find((s) => s.id === id))
    .filter(Boolean);

  const lang = session.language;
  const optionsText = slots
    .map((s, i) => {
      const when = formatWhen(s!.startsAt, lang);
      return lang === "sw"
        ? `Nafasi ${i + 1}, ${when}, daktari ${s!.doctorName}.`
        : `Option ${i + 1}, ${when}, doctor ${s!.doctorName}.`;
    })
    .join(" ");

  const intro =
    lang === "sw"
      ? `Habari, hii ni Hospitali ya Guru Nanak. ${optionsText} Bonyeza namba ya nafasi unayotaka, kisha hash.`
      : `Hello, this is Guru Nanak Hospital. ${optionsText} Press the number for your slot, then hash.`;

  const now = new Date().toISOString();
  updateStore((s) => ({
    ...s,
    callSessions: s.callSessions.map((c) =>
      c.id === sessionId
        ? {
            ...c,
            transcript: [
              ...c.transcript,
              { role: "agent", text: intro, at: now },
            ],
            outcome: "answered",
            updatedAt: now,
          }
        : c
    ),
  }));

  const xml = xmlResponse(
    `${say(intro, lang)}${getDigits({
      callbackUrl,
      prompt:
        lang === "sw"
          ? "Bonyeza 1, 2 au 3."
          : "Press 1, 2 or 3.",
      numDigits: 1,
    })}`
  );

  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
