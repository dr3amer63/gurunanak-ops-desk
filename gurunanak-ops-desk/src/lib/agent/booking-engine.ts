import { getFreeSlots } from "@/lib/db/slots";
import type { Language, OpsStore, Specialty } from "@/lib/db/types";
import { formatWhen } from "@/lib/format";

export type AgentTurn = {
  reply: string;
  language: Language;
  transcript: { role: "agent" | "caller"; text: string; at: string }[];
  offeredSlots?: {
    id: string;
    label: string;
    clinic: string;
    doctorName: string;
  }[];
  confirmed?: { bookingId?: string; slotId: string };
  toolTrace: string[];
};

function detectLang(text: string, fallback: Language): Language {
  const t = text.toLowerCase();
  if (
    /\b(habari|nafasi|miadi|kesho|asubuhi|kliniki|sukari|presha|sawa|nataka)\b/.test(
      t
    )
  ) {
    return "sw";
  }
  if (/\b(hello|appointment|tomorrow|morning|clinic|please)\b/.test(t)) {
    return "en";
  }
  return fallback;
}

function detectSpecialty(text: string): Specialty {
  const t = text.toLowerCase();
  if (/sukari|diabetes|sugar|hba1c/.test(t)) return "diabetes";
  if (/presha|pressure|bp|blood pressure|hypertension/.test(t)) return "bp";
  return "general";
}

function clinicFor(specialty: Specialty): string {
  if (specialty === "diabetes") return "Diabetes Clinic";
  if (specialty === "bp") return "Blood Pressure Clinic";
  return "General Outpatient";
}

export function runBookingTurn(opts: {
  store: OpsStore;
  message: string;
  patientId?: string;
  languageHint?: Language;
}): AgentTurn {
  const now = new Date().toISOString();
  const patient = opts.patientId
    ? opts.store.patients.find((p) => p.id === opts.patientId)
    : undefined;
  const language = detectLang(
    opts.message,
    opts.languageHint || patient?.language || "sw"
  );
  const specialty = detectSpecialty(opts.message);
  const clinic = clinicFor(specialty);
  const toolTrace: string[] = [];

  toolTrace.push(`lookup_patient:${patient?.id || "anonymous"}`);
  const slots = getFreeSlots({
    slots: opts.store.slots,
    clinic,
    specialty,
  }).slice(0, 3);
  toolTrace.push(`get_free_slots:${clinic}:${specialty}:${slots.length}`);

  const offeredSlots = slots.map((s) => ({
    id: s.id,
    label: formatWhen(s.startsAt, language),
    clinic: s.clinic,
    doctorName: s.doctorName,
  }));

  const name = patient?.name?.split(" ")[0] || (language === "sw" ? "ndugu" : "there");

  let reply: string;
  if (slots.length === 0) {
    reply =
      language === "sw"
        ? `Samahani ${name}, kwa sasa hakuna nafasi katika ${clinic}. Naweza kukuweka kwenye orodha ya kupigiwa baadaye.`
        : `Sorry ${name}, no free slots in ${clinic} right now. I can note a callback.`;
  } else if (language === "sw") {
    const lines = offeredSlots
      .map((s, i) => `${i + 1}) ${s.label} — ${s.doctorName}`)
      .join("\n");
    reply = `Sawa ${name}, naona unahitaji ${clinic}. Nafasi zilizopo:\n${lines}\nChagua 1, 2 au 3 nithibitishe.`;
  } else {
    const lines = offeredSlots
      .map((s, i) => `${i + 1}) ${s.label} — ${s.doctorName}`)
      .join("\n");
    reply = `Okay ${name}, for ${clinic} I have:\n${lines}\nReply 1, 2 or 3 to confirm.`;
  }

  return {
    reply,
    language,
    transcript: [
      { role: "caller", text: opts.message, at: now },
      { role: "agent", text: reply, at: now },
    ],
    offeredSlots,
    toolTrace,
  };
}

export function confirmChoice(opts: {
  store: OpsStore;
  choice: number;
  offeredSlotIds: string[];
  patientId?: string;
  language: Language;
  priorTranscript?: AgentTurn["transcript"];
}): AgentTurn {
  const now = new Date().toISOString();
  const slotId = opts.offeredSlotIds[opts.choice - 1];
  const slot = opts.store.slots.find((s) => s.id === slotId);
  const patient = opts.patientId
    ? opts.store.patients.find((p) => p.id === opts.patientId)
    : undefined;
  const toolTrace = [`confirm_booking:choice=${opts.choice}`];

  if (!slot || slot.taken) {
    const reply =
      opts.language === "sw"
        ? "Samahani, nafasi hiyo haipatikani tena. Nitakupa nyingine."
        : "Sorry, that slot was just taken. I can offer others.";
    return {
      reply,
      language: opts.language,
      transcript: [
        ...(opts.priorTranscript || []),
        { role: "caller", text: String(opts.choice), at: now },
        { role: "agent", text: reply, at: now },
      ],
      toolTrace,
    };
  }

  const when = formatWhen(slot.startsAt, opts.language);
  const name = patient?.name?.split(" ")[0] || "";
  const reply =
    opts.language === "sw"
      ? `Sawa${name ? ` ${name}` : ""}, tumekuwekea ${slot.clinic} ${when} na ${slot.doctorName}. Nitakutumia SMS ya confirmation. Karibu Guru Nanak.`
      : `Confirmed${name ? ` ${name}` : ""}: ${slot.clinic} on ${when} with ${slot.doctorName}. I'll send an SMS confirmation. Welcome to Guru Nanak.`;

  return {
    reply,
    language: opts.language,
    transcript: [
      ...(opts.priorTranscript || []),
      { role: "caller", text: String(opts.choice), at: now },
      { role: "agent", text: reply, at: now },
    ],
    confirmed: { slotId: slot.id, bookingId: undefined },
    toolTrace,
  };
}

export function runOutreachTurn(opts: {
  store: OpsStore;
  referralId: string;
}): AgentTurn {
  const now = new Date().toISOString();
  const referral = opts.store.referrals.find((r) => r.id === opts.referralId);
  if (!referral) {
    return {
      reply: "Referral not found",
      language: "en",
      transcript: [],
      toolTrace: ["list_outreach_queue:miss"],
    };
  }
  const language = referral.language;
  const specialty =
    referral.condition === "diabetes"
      ? "diabetes"
      : referral.condition === "blood_pressure"
        ? "bp"
        : "general";
  const clinic =
    specialty === "diabetes"
      ? "Diabetes Clinic"
      : specialty === "bp"
        ? "Blood Pressure Clinic"
        : "General Outpatient";
  const slots = getFreeSlots({
    slots: opts.store.slots,
    clinic,
    specialty,
  }).slice(0, 2);

  const offeredSlots = slots.map((s) => ({
    id: s.id,
    label: formatWhen(s.startsAt, language),
    clinic: s.clinic,
    doctorName: s.doctorName,
  }));

  const reply =
    language === "sw"
      ? `Habari ${referral.patientName.split(" ")[0]}, ninakupigia kutoka Hospitali ya Guru Nanak kuhusu rufaa ya kambi ya ${referral.condition === "diabetes" ? "sukari" : "presha"}. Tuna nafasi: ${offeredSlots.map((s, i) => `${i + 1}) ${s.label}`).join(", ") || "tutakupigia tena"}. Unaweza kuja?`
      : `Hello ${referral.patientName.split(" ")[0]}, calling from Guru Nanak about your camp ${referral.condition.replace("_", " ")} referral. Available: ${offeredSlots.map((s, i) => `${i + 1}) ${s.label}`).join(", ") || "we'll call again"}. Can you come in?`;

  return {
    reply,
    language,
    transcript: [{ role: "agent", text: reply, at: now }],
    offeredSlots,
    toolTrace: [
      `list_outreach_queue:${referral.id}`,
      `get_free_slots:${slots.length}`,
    ],
  };
}
