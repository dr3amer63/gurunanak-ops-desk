export type Language = "en" | "sw";
export type Channel = "phone" | "online" | "whatsapp" | "walk-in";

export type BookingStatus =
  | "new"
  | "confirmed"
  | "propose_new"
  | "callback"
  | "declined"
  | "closed";

export type CampStatus =
  | "referred"
  | "contacted"
  | "booked"
  | "attended"
  | "missed"
  | "closed";

export type ResultStep =
  | "ordered"
  | "sample_collected"
  | "in_lab"
  | "ready"
  | "collected";

export type ResultFlag = "on_track" | "delayed" | "missing";

export interface Slot {
  id: string;
  clinic: string;
  doctor: string;
  startsAt: string;
  durationMin: number;
  taken: boolean;
}

export interface BookingRequest {
  id: string;
  patientName: string;
  phone: string;
  language: Language;
  channel: Channel;
  clinic: string;
  preferredDay?: string;
  notes?: string;
  status: BookingStatus;
  slotId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampReferral {
  id: string;
  patientName: string;
  phone: string;
  language: Language;
  condition: "diabetes" | "blood_pressure" | "other";
  urgency: "critical" | "high" | "routine";
  campName: string;
  preferredCallTime?: string;
  status: CampStatus;
  appointmentAt?: string;
  lastOutcome?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestResult {
  id: string;
  patientName: string;
  phone: string;
  receiptNo: string;
  testName: string;
  step: ResultStep;
  orderedAt: string;
  updatedAt: string;
  expectedReadyAt: string;
  flag: ResultFlag;
}

export interface OpsData {
  slots: Slot[];
  bookings: BookingRequest[];
  referrals: CampReferral[];
  results: TestResult[];
}
