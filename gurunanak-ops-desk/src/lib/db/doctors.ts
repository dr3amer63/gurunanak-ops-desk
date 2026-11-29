import type { Doctor } from "./types";

export const DOCTORS: Doctor[] = [
  {
    id: "doc-amina",
    name: "Dr. Amina Otieno",
    clinics: ["Diabetes Clinic"],
    specialties: ["diabetes", "general"],
    workingDays: [1, 2, 3, 4, 5],
    slotMinutes: 30,
    bestFor: ["diabetes", "HbA1c follow-up", "camp diabetes referrals"],
  },
  {
    id: "doc-rajesh",
    name: "Dr. Rajesh Patel",
    clinics: ["Blood Pressure Clinic"],
    specialties: ["bp", "general"],
    workingDays: [1, 3, 5],
    slotMinutes: 20,
    bestFor: ["hypertension", "blood pressure", "camp BP referrals"],
  },
  {
    id: "doc-grace",
    name: "Dr. Grace Wanjiku",
    clinics: ["General Outpatient"],
    specialties: ["general"],
    workingDays: [1, 2, 3, 4, 5],
    slotMinutes: 15,
    bestFor: ["general OPD", "results review"],
  },
  {
    id: "doc-joseph",
    name: "Dr. Joseph Kimani",
    clinics: ["Diabetes Clinic", "General Outpatient"],
    specialties: ["diabetes", "general"],
    workingDays: [2, 4, 6],
    slotMinutes: 25,
    bestFor: ["diabetes education", "weekend diabetes"],
  },
];

export function scoreDoctor(
  doctor: Doctor,
  specialty?: "diabetes" | "bp" | "general"
): number {
  if (!specialty) return 1;
  if (doctor.specialties[0] === specialty) return 10;
  if (doctor.specialties.includes(specialty)) return 6;
  if (doctor.specialties.includes("general")) return 2;
  return 0;
}
