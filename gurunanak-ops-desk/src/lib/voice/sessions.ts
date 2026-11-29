import fs from "fs";
import path from "path";
import type { Language } from "@/lib/db/types";

export type VoiceSession = {
  id: string;
  purpose: "booking" | "outreach";
  patientId?: string;
  referralId?: string;
  language: Language;
  phone: string;
  offeredSlotIds: string[];
  createdAt: string;
};

const FILE = path.join(process.cwd(), "data", "voice-sessions.json");

function readAll(): Record<string, VoiceSession> {
  try {
    if (!fs.existsSync(FILE)) return {};
    return JSON.parse(fs.readFileSync(FILE, "utf8")) as Record<
      string,
      VoiceSession
    >;
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, VoiceSession>) {
  const dir = path.dirname(FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

export function saveVoiceSession(session: VoiceSession) {
  const all = readAll();
  all[session.id] = session;
  writeAll(all);
}

export function getVoiceSession(id: string) {
  return readAll()[id];
}

export function findVoiceSessionByPhone(phone: string) {
  const normalized = phone.replace(/\s+/g, "");
  return Object.values(readAll()).find((s) =>
    s.phone.replace(/\s+/g, "").endsWith(normalized.slice(-9))
  );
}
