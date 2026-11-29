import { autoBook, autoBookOutreach, type AgentTurn } from "./booking-engine";
import type { Language, OpsStore, Specialty } from "@/lib/db/types";

/**
 * Coordinator: turns caller text (from Paza) into a booking action.
 * - Default: rule engine (no LLM) — enough for clinic/slot booking
 * - Optional: OPENAI_API_KEY for freer Kiswahili understanding, still books via same tools
 */
export async function coordinateBooking(opts: {
  store: OpsStore;
  spokenText?: string;
  patientId?: string;
  referralId?: string;
  languageHint?: Language;
}): Promise<AgentTurn & { coordinator: "rules" | "llm" }> {
  const spoken = (opts.spokenText || "").trim();

  if (opts.referralId) {
    // Camp outreach: still auto-book best slot; spoken text can bias specialty
    const specialty = specialtyFromText(spoken);
    if (specialty) {
      const turn = autoBook({
        store: opts.store,
        message: spoken || "rufaa ya kambi",
        patientId: opts.patientId,
        languageHint: opts.languageHint,
        specialty,
      });
      return { ...turn, coordinator: "rules" };
    }
    const turn = autoBookOutreach({
      store: opts.store,
      referralId: opts.referralId,
    });
    return { ...turn, coordinator: "rules" };
  }

  const llm = await tryLlmSpecialty(spoken);
  const turn = autoBook({
    store: opts.store,
    message: spoken || "Nataka miadi",
    patientId: opts.patientId,
    languageHint: opts.languageHint,
    specialty: llm.specialty,
  });

  return {
    ...turn,
    coordinator: llm.used ? "llm" : "rules",
    toolTrace: [
      ...(llm.used ? [`llm_specialty:${llm.specialty}`] : ["rules_only"]),
      ...turn.toolTrace,
    ],
  };
}

function specialtyFromText(text: string): Specialty | undefined {
  const t = text.toLowerCase();
  if (!t) return undefined;
  if (/sukari|diabetes|sugar|hba1c/.test(t)) return "diabetes";
  if (/presha|pressure|bp|blood|hypertension|shinikizo/.test(t)) return "bp";
  if (/general|opd|daktari|miadi|appointment|kliniki/.test(t)) return "general";
  return undefined;
}

async function tryLlmSpecialty(
  spoken: string
): Promise<{ used: boolean; specialty?: Specialty }> {
  const key = process.env.OPENAI_API_KEY;
  if (!key || !spoken) return { used: false };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You route hospital booking intent. Reply with ONLY one word: diabetes, bp, or general. Caller may speak Kiswahili or English.",
          },
          { role: "user", content: spoken },
        ],
      }),
    });
    if (!res.ok) return { used: false };
    const data = await res.json();
    const raw = String(data.choices?.[0]?.message?.content || "")
      .trim()
      .toLowerCase();
    const specialty: Specialty =
      raw.includes("diabetes") || raw.includes("sukari")
        ? "diabetes"
        : raw.includes("bp") || raw.includes("presha")
          ? "bp"
          : "general";
    return { used: true, specialty };
  } catch {
    return { used: false };
  }
}
