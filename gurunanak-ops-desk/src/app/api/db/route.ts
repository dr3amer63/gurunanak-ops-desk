import { NextResponse } from "next/server";
import { readStore, resetStore } from "@/lib/db/store";

export const runtime = "nodejs";

export async function GET() {
  const store = readStore();
  return NextResponse.json(store);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (body?.action === "reset") {
    const store = resetStore();
    return NextResponse.json(store);
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
