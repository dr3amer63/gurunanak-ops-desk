import synthea from "@/lib/data/synthea-ops.json";
import { DOCTORS } from "./doctors";
import { generateSlots } from "./slots";
import type {
  Booking,
  LabOrder,
  OpsStore,
  Patient,
  Referral,
} from "./types";

type SyntheaPayload = {
  patients: {
    id: string;
    syntheaId: string;
    name: string;
    birthDate?: string;
    gender?: string;
    phone: string;
    language: "en" | "sw";
    conditions: string[];
  }[];
  referrals: {
    patientId: string;
    patientName: string;
    phone: string;
    language: "en" | "sw";
    condition: "diabetes" | "blood_pressure" | "other";
    urgency: "critical" | "high" | "routine";
    campName: string;
    status: "referred" | "contacted";
    createdAt: string;
    conditionLabel?: string;
  }[];
  labs: {
    patientId: string;
    patientName: string;
    phone: string;
    testName: string;
    value?: string;
    unit?: string;
    observedAt: string;
  }[];
};

const data = synthea as SyntheaPayload;

export function buildSeedStore(): OpsStore {
  const now = new Date().toISOString();
  const patients: Patient[] = data.patients.map((p) => ({
    ...p,
    language: p.language,
  }));

  const referrals: Referral[] = data.referrals.map((r, i) => ({
    id: `ref-${i + 1}`,
    patientId: r.patientId,
    patientName: r.patientName,
    phone: r.phone,
    language: r.language,
    condition: r.condition,
    urgency: r.urgency,
    campName: r.campName,
    status: r.status,
    createdAt: r.createdAt,
    updatedAt: r.createdAt,
  }));

  const labOrders: LabOrder[] = data.labs.slice(0, 40).map((l, i) => {
    const orderedAt = l.observedAt || now;
    const ages = i % 4;
    const status =
      ages === 0
        ? "ready"
        : ages === 1
          ? "processing"
          : ages === 2
            ? "sample_collected"
            : "ordered";
    return {
      id: `lab-seed-${i + 1}`,
      patientId: l.patientId,
      patientName: l.patientName,
      phone: l.phone,
      receiptNo: `GN-LAB-${2000 + i}`,
      testName: l.testName,
      value: status === "ready" ? l.value : undefined,
      unit: l.unit,
      status,
      orderedAt,
      updatedAt: orderedAt,
      expectedReadyAt: new Date(
        new Date(orderedAt).getTime() + 60 * 60 * 1000
      ).toISOString(),
      readyAt: status === "ready" ? orderedAt : undefined,
    };
  });

  const bookings: Booking[] = patients.slice(0, 8).map((p, i) => ({
    id: `bk-seed-${i + 1}`,
    patientId: p.id,
    patientName: p.name,
    phone: p.phone,
    language: p.language,
    channel: i % 2 === 0 ? "phone" : "online",
    clinic:
      p.conditions.some((c) => /diabetes/i.test(c))
        ? "Diabetes Clinic"
        : p.conditions.some((c) => /hyperten|blood pressure/i.test(c))
          ? "Blood Pressure Clinic"
          : "General Outpatient",
    specialty: p.conditions.some((c) => /diabetes/i.test(c))
      ? "diabetes"
      : p.conditions.some((c) => /hyperten|blood pressure/i.test(c))
        ? "bp"
        : "general",
    status: i < 3 ? "new" : i === 3 ? "callback" : "new",
    preferredDay: p.language === "sw" ? "Kesho asubuhi" : "Tomorrow morning",
    createdAt: new Date(Date.now() - (i + 1) * 3 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - (i + 1) * 2 * 3600 * 1000).toISOString(),
  }));

  return {
    doctors: DOCTORS,
    patients,
    slots: generateSlots(7),
    bookings,
    referrals,
    outreachFeedback: [],
    callSessions: [],
    labOrders,
    visits: [],
    queueSnapshots: [],
    journeyEvents: [],
    visitBriefs: [],
    meta: {
      seededAt: now,
      source: "Synthea 100 Sample CSV + Guru Nanak doctor rules",
    },
  };
}
