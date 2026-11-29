export type Language = "en" | "sw";
export type Channel = "phone" | "online" | "whatsapp" | "walk-in" | "agent";

export type Specialty = "diabetes" | "bp" | "general";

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

export type VisitStage =
  | "waiting_clinician"
  | "with_clinician"
  | "at_lab"
  | "awaiting_results"
  | "results_review"
  | "pharmacy"
  | "completed";

export type HospitalEventType =
  | "reception.checked_in"
  | "consult.started"
  | "lab.ordered"
  | "specimen.collected"
  | "lab.result_posted"
  | "results.review_started"
  | "rx.prescribed"
  | "rx.dispensed"
  | "brief.amended";

export type OutreachOutcome =
  | "reached"
  | "no_answer"
  | "booked"
  | "refused"
  | "callback";

export interface Doctor {
  id: string;
  name: string;
  clinics: string[];
  specialties: Specialty[];
  workingDays: number[]; // 0=Sun .. 6=Sat
  slotMinutes: number;
  bestFor: string[];
}

export interface Patient {
  id: string;
  syntheaId: string;
  name: string;
  birthDate?: string;
  gender?: string;
  phone: string;
  language: Language;
  conditions: string[];
}

export interface Slot {
  id: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  specialty: Specialty;
  startsAt: string;
  durationMin: number;
  taken: boolean;
  bookingId?: string;
}

export interface Booking {
  id: string;
  patientId: string;
  patientName: string;
  phone: string;
  language: Language;
  channel: Channel;
  clinic: string;
  specialty?: Specialty;
  preferredDay?: string;
  notes?: string;
  status: BookingStatus;
  slotId?: string;
  callSessionId?: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
}

export interface Referral {
  id: string;
  patientId: string;
  patientName: string;
  phone: string;
  language: Language;
  condition: "diabetes" | "blood_pressure" | "other";
  urgency: "critical" | "high" | "routine";
  campName: string;
  status: CampStatus;
  appointmentAt?: string;
  lastOutcome?: string;
  createdAt: string;
  updatedAt: string;
  lastOutreachAt?: string;
}

export interface OutreachFeedback {
  id: string;
  referralId: string;
  callSessionId?: string;
  outcome: OutreachOutcome;
  notes: string;
  createdAt: string;
}

export interface CallSession {
  id: string;
  direction: "inbound" | "outbound";
  purpose: "booking" | "outreach";
  patientId?: string;
  referralId?: string;
  language: Language;
  transcript: { role: "agent" | "caller"; text: string; at: string }[];
  outcome?: string;
  bookingId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabOrder {
  id: string;
  visitId?: string;
  patientId: string;
  patientName: string;
  phone: string;
  receiptNo: string;
  testName: string;
  value?: string;
  unit?: string;
  status: "ordered" | "sample_collected" | "processing" | "ready" | "reviewed";
  orderedAt: string;
  updatedAt: string;
  expectedReadyAt: string;
  readyAt?: string;
}

export interface Visit {
  id: string;
  patientId: string;
  patientName: string;
  bookingId?: string;
  stage: VisitStage;
  stageEnteredAt: string;
  createdAt: string;
  resultReady?: boolean;
}

export interface QueueSnapshot {
  visitId: string;
  stage: VisitStage;
  position: number;
  aheadCount: number;
  etaMinutes: number;
  updatedAt: string;
}

export interface JourneyEvent {
  id: string;
  visitId: string;
  type: HospitalEventType;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface VisitBrief {
  visitId: string;
  patientId: string;
  patientName: string;
  whyHere: string;
  history: string[];
  todayPath: string[];
  labs: string[];
  openActions: string[];
  assessment?: string;
  plan?: string;
  updatedAt: string;
}

export interface OpsStore {
  doctors: Doctor[];
  patients: Patient[];
  slots: Slot[];
  bookings: Booking[];
  referrals: Referral[];
  outreachFeedback: OutreachFeedback[];
  callSessions: CallSession[];
  labOrders: LabOrder[];
  visits: Visit[];
  queueSnapshots: QueueSnapshot[];
  journeyEvents: JourneyEvent[];
  visitBriefs: VisitBrief[];
  meta: {
    seededAt: string;
    source: string;
  };
}
