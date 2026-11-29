import { NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/db/store";
import type { HospitalEventType } from "@/lib/db/types";
import { applyHospitalEvent } from "@/lib/journey/reducer";

export const runtime = "nodejs";

const ALLOWED: HospitalEventType[] = [
  "reception.checked_in",
  "consult.started",
  "lab.ordered",
  "specimen.collected",
  "lab.result_posted",
  "results.review_started",
  "rx.prescribed",
  "rx.dispensed",
  "brief.amended",
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const type = body.type as HospitalEventType;
    const visitId = body.visitId as string;
    if (!visitId || !ALLOWED.includes(type)) {
      return NextResponse.json(
        { error: "visitId and valid type required" },
        { status: 400 }
      );
    }
    const store = readStore();
    const next = applyHospitalEvent(store, {
      visitId,
      type,
      payload: body.payload || {},
    });
    writeStore(next);
    const visit = next.visits.find((v) => v.id === visitId);
    const queue = next.queueSnapshots.find((q) => q.visitId === visitId);
    const brief = next.visitBriefs.find((b) => b.visitId === visitId);
    return NextResponse.json({
      visit,
      queue,
      brief,
      event: next.journeyEvents[0],
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Event failed" },
      { status: 400 }
    );
  }
}
