import type {
  JourneyEvent,
  LabOrder,
  OpsStore,
  Visit,
  VisitBrief,
} from "@/lib/db/types";

const EVENT_LABEL: Record<string, string> = {
  "reception.checked_in": "Checked in at reception",
  "consult.started": "Consultation started",
  "lab.ordered": "Lab ordered",
  "specimen.collected": "Specimen collected",
  "lab.result_posted": "Lab result posted",
  "results.review_started": "Results review started",
  "rx.prescribed": "Prescription issued",
  "rx.dispensed": "Medication dispensed",
  "brief.amended": "Brief amended",
};

export function compileBrief(
  store: OpsStore,
  visit: Visit,
  events: JourneyEvent[],
  labOrders: LabOrder[]
): VisitBrief {
  const patient = store.patients.find((p) => p.id === visit.patientId);
  const referral = store.referrals.find((r) => r.patientId === visit.patientId);
  const visitEvents = events
    .filter((e) => e.visitId === visit.id)
    .slice()
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  const whyHere = referral
    ? `Camp referral (${referral.condition.replace("_", " ")}) — ${referral.campName}`
    : visit.bookingId
      ? "Booked clinic visit"
      : "Walk-in / scheduled visit";

  const history = patient?.conditions?.slice(0, 5) || [];
  const todayPath = visitEvents.map(
    (e) => EVENT_LABEL[e.type] || e.type
  );

  const labs = labOrders
    .filter((l) => l.visitId === visit.id || l.patientId === visit.patientId)
    .slice(0, 6)
    .map((l) => {
      const val = l.value ? ` = ${l.value}` : "";
      return `${l.testName}${val} [${l.status}]`;
    });

  const openActions: string[] = [];
  if (visit.stage === "awaiting_results" && !visit.resultReady) {
    openActions.push("Waiting for lab results");
  }
  if (visit.stage === "awaiting_results" && visit.resultReady) {
    openActions.push("Results ready — awaiting clinician review");
  }
  if (visit.stage === "results_review") {
    openActions.push("Clinician reviewing results with patient");
  }
  if (visit.stage === "pharmacy") {
    openActions.push("Pending pharmacy dispense");
  }
  if (visit.stage === "waiting_clinician") {
    openActions.push("In waiting line for clinician");
  }

  const existing = store.visitBriefs.find((b) => b.visitId === visit.id);

  return {
    visitId: visit.id,
    patientId: visit.patientId,
    patientName: visit.patientName,
    whyHere,
    history,
    todayPath,
    labs,
    openActions,
    assessment: existing?.assessment,
    plan: existing?.plan,
    updatedAt: new Date().toISOString(),
  };
}
