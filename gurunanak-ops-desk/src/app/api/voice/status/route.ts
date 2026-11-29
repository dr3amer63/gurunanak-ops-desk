import { NextResponse } from "next/server";
import { speechConfigured } from "@/lib/voice/at";

export const runtime = "nodejs";

export async function GET() {
  const cfg = speechConfigured();
  return NextResponse.json({
    ...cfg,
    canDial: cfg.africastalking,
    canBrowserCall: true,
    canHearWithPaza: cfg.paza,
    canSpeakWithAzure: cfg.azureTts,
    recommended: cfg.africastalking ? "africastalking" : "browser",
    note: cfg.africastalking
      ? "Africa's Talking ready for PSTN dial."
      : "AT not ready — use browser softphone (mic + TTS). No carrier approval needed. Twilio trial is the next PSTN option if you need a real number fast.",
  });
}
