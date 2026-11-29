import { DOCTORS, scoreDoctor } from "./doctors";
import type { Slot, Specialty } from "./types";

function atDay(offsetDays: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function generateSlots(daysAhead = 7): Slot[] {
  const slots: Slot[] = [];
  let n = 0;
  for (let day = 1; day <= daysAhead; day++) {
    const date = atDay(day, 9);
    const dow = date.getDay();
    for (const doc of DOCTORS) {
      if (!doc.workingDays.includes(dow)) continue;
      const clinic = doc.clinics[0];
      const specialty = doc.specialties[0];
      const startHours = [9, 10, 11, 14, 15];
      for (const h of startHours) {
        n += 1;
        const starts = atDay(day, h);
        if (starts.getDay() !== dow) continue;
        slots.push({
          id: `slot-${n}`,
          doctorId: doc.id,
          doctorName: doc.name,
          clinic,
          specialty,
          startsAt: starts.toISOString(),
          durationMin: doc.slotMinutes,
          taken: false,
        });
      }
    }
  }
  return slots;
}

export function getFreeSlots(opts: {
  slots: Slot[];
  clinic?: string;
  specialty?: Specialty;
  dayIso?: string;
}): Slot[] {
  const { slots, clinic, specialty, dayIso } = opts;
  const free = slots.filter((s) => {
    if (s.taken) return false;
    if (clinic && s.clinic !== clinic) return false;
    if (specialty && s.specialty !== specialty && s.specialty !== "general") {
      // allow general slots only if no specialty filter match later
    }
    if (dayIso) {
      const day = dayIso.slice(0, 10);
      if (!s.startsAt.startsWith(day)) return false;
    }
    return true;
  });

  return free
    .map((s) => {
      const doc = DOCTORS.find((d) => d.id === s.doctorId);
      const score = doc ? scoreDoctor(doc, specialty) : 0;
      return { s, score };
    })
    .filter((x) => !specialty || x.score > 0 || x.s.specialty === "general")
    .sort((a, b) => b.score - a.score || a.s.startsAt.localeCompare(b.s.startsAt))
    .map((x) => x.s);
}
