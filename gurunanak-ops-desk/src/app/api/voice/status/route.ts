import { NextResponse } from "next/server";
import { speechConfigured } from "@/lib/voice/at";

export const runtime = "nodejs";

export async function GET() {
  const cfg = speechConfigured();
  return NextResponse.json({
    ...cfg,
    canDial: cfg.africastalking,
    canHearWithPaza: cfg.paza,
    canSpeakWithAzure: cfg.azureTts,
    note: cfg.africastalking
      ? "Africa's Talking ready — agents can place/answer calls when webhooks are public."
      : "No live calling yet. Add AT_USERNAME, AT_API_KEY, AT_VOICE_NUMBER (+ optional HF_TOKEN / AZURE_SPEECH_KEY).",
  });
}
