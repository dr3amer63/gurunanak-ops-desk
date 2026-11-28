import type {
  BookingStatus,
  CampStatus,
  Channel,
  Language,
  ResultFlag,
  ResultStep,
} from "./types";

export function formatWhen(iso: string, lang: Language = "en"): string {
  const d = new Date(iso);
  return d.toLocaleString(lang === "sw" ? "sw-KE" : "en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function hoursSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60);
}

export function relativeAge(iso: string, lang: Language): string {
  const h = hoursSince(iso);
  if (h < 1) return lang === "sw" ? "chini ya saa 1" : "< 1h ago";
  if (h < 24) {
    const n = Math.floor(h);
    return lang === "sw" ? `saa ${n} zilizopita` : `${n}h ago`;
  }
  const d = Math.floor(h / 24);
  return lang === "sw" ? `siku ${d} zilizopita` : `${d}d ago`;
}

export function labelChannel(c: Channel, lang: Language): string {
  const map = {
    en: {
      phone: "Phone",
      online: "Online",
      whatsapp: "WhatsApp",
      "walk-in": "Walk-in",
    },
    sw: {
      phone: "Simu",
      online: "Mtandaoni",
      whatsapp: "WhatsApp",
      "walk-in": "Amekuja",
    },
  };
  return map[lang][c];
}

export function labelBookingStatus(s: BookingStatus, lang: Language): string {
  const map = {
    en: {
      new: "New",
      confirmed: "Confirmed",
      propose_new: "Propose new time",
      callback: "Needs callback",
      declined: "Declined",
      closed: "Closed",
    },
    sw: {
      new: "Mpya",
      confirmed: "Imethibitishwa",
      propose_new: "Pendekeza muda mpya",
      callback: "Inahitaji kupigiwa",
      declined: "Imekataliwa",
      closed: "Imefungwa",
    },
  };
  return map[lang][s];
}

export function labelCampStatus(s: CampStatus, lang: Language): string {
  const map = {
    en: {
      referred: "Referred",
      contacted: "Contacted",
      booked: "Booked",
      attended: "Attended",
      missed: "Missed",
      closed: "Closed",
    },
    sw: {
      referred: "Amerejelewa",
      contacted: "Amewasiliana",
      booked: "Amewekwa miadi",
      attended: "Alihudhuria",
      missed: "Alikosa",
      closed: "Imefungwa",
    },
  };
  return map[lang][s];
}

export function labelStep(s: ResultStep, lang: Language): string {
  const map = {
    en: {
      ordered: "Ordered",
      sample_collected: "Sample collected",
      in_lab: "In lab",
      ready: "Ready",
      collected: "Collected / shared",
    },
    sw: {
      ordered: "Imeagizwa",
      sample_collected: "Sampuli imechukuliwa",
      in_lab: "Katika maabara",
      ready: "Tayari",
      collected: "Imechukuliwa / kushirikiwa",
    },
  };
  return map[lang][s];
}

export function labelFlag(f: ResultFlag, lang: Language): string {
  const map = {
    en: { on_track: "On track", delayed: "Delayed", missing: "Missing" },
    sw: { on_track: "Iko sawa", delayed: "Imechelewa", missing: "Haipatikani" },
  };
  return map[lang][f];
}

export function confirmSms(
  name: string,
  when: string,
  clinic: string,
  lang: Language
): string {
  if (lang === "sw") {
    return `Habari ${name}, miadi yako katika ${clinic} imethibitishwa: ${when}. Jibu 1 kuthibitisha, 2 kubadilisha. — Guru Nanak`;
  }
  return `Hi ${name}, your ${clinic} visit is confirmed for ${when}. Reply 1 to confirm, 2 to reschedule. — Guru Nanak`;
}
