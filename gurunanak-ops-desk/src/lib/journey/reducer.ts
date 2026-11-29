import type {
  HospitalEventType,
  JourneyEvent,
  LabOrder,
  OpsStore,
  QueueSnapshot,
  Visit,
  VisitStage,
} from "@/lib/db/types";
import { compileBrief } from "./brief";

const STAGE_FROM_EVENT: Partial<Record<HospitalEventType, VisitStage>> = {
  "reception.checked_in": "waiting_clinician",
  "consult.started": "with_clinician",
  "lab.ordered": "at_lab",
  "specimen.collected": "awaiting_results",
  "results.review_started": "results_review",
  "rx.prescribed": "pharmacy",
  "rx.dispensed": "completed",
};

const ETA_BY_STAGE: Record<VisitStage, number> = {
  waiting_clinician: 12,
  with_clinician: 20,
  at_lab: 15,
  awaiting_results: 60,
  results_review: 15,
  pharmacy: 10,
  completed: 0,
};

export function applyHospitalEvent(
  store: OpsStore,
  input: {
    visitId: string;
    type: HospitalEventType;
    payload?: Record<string, unknown>;
  }
): OpsStore {
  const visit = store.visits.find((v) => v.id === input.visitId);
  if (!visit) throw new Error(`Visit not found: ${input.visitId}`);

  const now = new Date().toISOString();
  const event: JourneyEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    visitId: input.visitId,
    type: input.type,
    payload: input.payload ?? {},
    createdAt: now,
  };

  const nextStage = STAGE_FROM_EVENT[input.type];
  let visits = store.visits;
  let labOrders = store.labOrders;

  if (nextStage) {
    visits = store.visits.map((v) =>
      v.id === visit.id
        ? {
            ...v,
            stage: nextStage,
            stageEnteredAt: now,
            resultReady:
              input.type === "lab.result_posted" ? true : v.resultReady,
          }
        : v
    );
  } else if (input.type === "lab.result_posted") {
    visits = store.visits.map((v) =>
      v.id === visit.id ? { ...v, resultReady: true } : v
    );
  }

  if (input.type === "lab.ordered") {
    const testName = String(input.payload?.testName || "Panel");
    const lab: LabOrder = {
      id: `lab-${Date.now()}`,
      visitId: visit.id,
      patientId: visit.patientId,
      patientName: visit.patientName,
      phone: store.patients.find((p) => p.id === visit.patientId)?.phone || "",
      receiptNo: `GN-LAB-${Math.floor(1000 + Math.random() * 9000)}`,
      testName,
      status: "ordered",
      orderedAt: now,
      updatedAt: now,
      expectedReadyAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    };
    labOrders = [lab, ...labOrders];
  }

  if (input.type === "specimen.collected") {
    labOrders = labOrders.map((l) =>
      l.visitId === visit.id && l.status === "ordered"
        ? { ...l, status: "sample_collected", updatedAt: now }
        : l
    );
  }

  if (input.type === "lab.result_posted") {
    labOrders = labOrders.map((l) =>
      l.visitId === visit.id
        ? {
            ...l,
            status: "ready",
            value: String(input.payload?.value || l.value || "Ready"),
            updatedAt: now,
            readyAt: now,
          }
        : l
    );
  }

  const journeyEvents = [event, ...store.journeyEvents];
  const updatedVisit = visits.find((v) => v.id === visit.id)!;
  const queueSnapshots = recomputeQueues(visits, labOrders);
  const brief = compileBrief(store, updatedVisit, journeyEvents, labOrders);
  const visitBriefs = [
    brief,
    ...store.visitBriefs.filter((b) => b.visitId !== visit.id),
  ];

  if (input.type === "brief.amended") {
    const assessment = String(input.payload?.assessment || brief.assessment || "");
    const plan = String(input.payload?.plan || brief.plan || "");
    visitBriefs[0] = {
      ...brief,
      assessment,
      plan,
      updatedAt: now,
    };
  }

  return {
    ...store,
    visits,
    labOrders,
    journeyEvents,
    queueSnapshots,
    visitBriefs,
  };
}

export function recomputeQueues(
  visits: Visit[],
  labOrders: LabOrder[]
): QueueSnapshot[] {
  const now = new Date().toISOString();
  const active = visits.filter((v) => v.stage !== "completed");
  const byStage = new Map<VisitStage, Visit[]>();
  for (const v of active) {
    const list = byStage.get(v.stage) || [];
    list.push(v);
    byStage.set(v.stage, list);
  }

  const snapshots: QueueSnapshot[] = [];
  for (const [stage, list] of byStage) {
    list.sort(
      (a, b) =>
        new Date(a.stageEnteredAt).getTime() -
        new Date(b.stageEnteredAt).getTime()
    );
    list.forEach((v, idx) => {
      let eta = ETA_BY_STAGE[stage] * (idx + 1);
      if (stage === "awaiting_results") {
        const lab = labOrders.find((l) => l.visitId === v.id);
        if (lab?.expectedReadyAt) {
          const mins = Math.max(
            0,
            Math.round(
              (new Date(lab.expectedReadyAt).getTime() - Date.now()) / 60000
            )
          );
          eta = mins + ETA_BY_STAGE.results_review * idx;
        }
      }
      snapshots.push({
        visitId: v.id,
        stage,
        position: idx + 1,
        aheadCount: idx,
        etaMinutes: eta,
        updatedAt: now,
      });
    });
  }
  return snapshots;
}
