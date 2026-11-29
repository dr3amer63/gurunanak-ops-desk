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

function specialtyFromReferral(
  condition: "diabetes" | "blood_pressure" | "other"
): Specialty {
  if (condition === "diabetes") return "diabetes";
  if (condition === "blood_pressure") return "bp";
  return "general";
}

/** Fully automated: pick best rule-scored slot and confirm in one turn. */
export function autoBook(opts: {
  store: OpsStore;
  message?: string;
  patientId?: string;
  languageHint?: Language;
  specialty?: Specialty;
}): AgentTurn {
  const now = new Date().toISOString();
  const patient = opts.patientId
    ? opts.store.patients.find((p) => p.id === opts.patientId)
    : undefined;
  const language = detectLang(
    opts.message || "",
    opts.languageHint || patient?.language || "sw"
  );
  const specialty =
    opts.specialty ||
    detectSpecialty(opts.message || "") ||
    (patient?.conditions.some((c) => /diabetes/i.test(c))
      ? "diabetes"
      : patient?.conditions.some((c) => /hyperten|blood pressure/i.test(c))
        ? "bp"
        : "general");
  const clinic = clinicFor(specialty);
  const toolTrace = [
    `lookup_patient:${patient?.id || "anonymous"}`,
    `auto_book:${clinic}:${specialty}`,
  ];

  const slots = getFreeSlots({
    slots: opts.store.slots,
    clinic,
    specialty,
  });
  toolTrace.push(`get_free_slots:${slots.length}`);

  const name =
    patient?.name?.split(" ")[0] || (language === "sw" ? "ndugu" : "there");

  if (slots.length === 0) {
    const reply =
      language === "sw"
        ? `Samahani ${name}, hakuna nafasi sasa katika ${clinic}. Umewekwa kwenye orodha ya kupigiwa.`
        : `Sorry ${name}, no slots in ${clinic} right now. You are on the callback list.`;
    return {
      reply,
      language,
      transcript: [
        {
          role: "caller",
          text: opts.message || "auto booking request",
          at: now,
        },
        { role: "agent", text: reply, at: now },
      ],
      toolTrace: [...toolTrace, "callback_queued"],
    };
  }

  const best = slots[0];
  const when = formatWhen(best.startsAt, language);
  const reply =
    language === "sw"
      ? `Sawa ${name}, tumekuwekea kiotomatiki ${best.clinic} ${when} na ${best.doctorName}. SMS ya confirmation inakuja. Karibu Guru Nanak.`
      : `Done ${name}: auto-booked ${best.clinic} on ${when} with ${best.doctorName}. SMS confirmation on the way. Welcome to Guru Nanak.`;

  toolTrace.push(`confirm_booking:auto:${best.id}`);

  return {
    reply,
    language,
    transcript: [
      {
        role: "caller",
        text: opts.message || "auto booking request",
        at: now,
      },
      { role: "agent", text: reply, at: now },
    ],
    offeredSlots: [
      {
        id: best.id,
        label: when,
        clinic: best.clinic,
        doctorName: best.doctorName,
      },
    ],
    confirmed: { slotId: best.id },
    toolTrace,
  };
}

export function autoBookOutreach(opts: {
  store: OpsStore;
  referralId: string;
}): AgentTurn {
  const referral = opts.store.referrals.find((r) => r.id === opts.referralId);
  if (!referral) {
    return {
      reply: "Referral not found",
      language: "en",
      transcript: [],
      toolTrace: ["list_outreach_queue:miss"],
    };
  }

  const specialty = specialtyFromReferral(referral.condition);
  const turn = autoBook({
    store: opts.store,
    patientId: referral.patientId,
    languageHint: referral.language,
    specialty,
    message:
      referral.language === "sw"
        ? `Rufaa ya kambi ${referral.condition}`
        : `Camp referral ${referral.condition}`,
  });

  if (!turn.confirmed) {
    return {
      ...turn,
      toolTrace: [
        `list_outreach_queue:${referral.id}`,
        ...turn.toolTrace,
        "outreach:no_slot",
      ],
    };
  }

  const when = turn.offeredSlots?.[0]?.label || "";
  const reply =
    referral.language === "sw"
      ? `Habari ${referral.patientName.split(" ")[0]}, ninakupigia kutoka Guru Nanak kuhusu rufaa ya kambi. Tumekuwekea miadi ${when}. Tutakutumia SMS. Asante.`
      : `Hello ${referral.patientName.split(" ")[0]}, calling from Guru Nanak about your camp referral. You are booked for ${when}. SMS follows. Thank you.`;

  return {
    ...turn,
    reply,
    transcript: [
      { role: "agent", text: reply, at: new Date().toISOString() },
    ],
    toolTrace: [`list_outreach_queue:${referral.id}`, ...turn.toolTrace],
  };
}
