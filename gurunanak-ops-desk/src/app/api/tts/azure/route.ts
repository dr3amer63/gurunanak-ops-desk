import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Azure Neural TTS — sw-KE-ZuriNeural / en-KE-AsiliaNeural
 */
export async function POST(req: Request) {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION || "eastus";
  const body = await req.json().catch(() => ({}));
  const text = String(body.text || "").slice(0, 1500);
  const language = body.language === "en" ? "en" : "sw";
  const voice =
    language === "en" ? "en-KE-AsiliaNeural" : "sw-KE-ZuriNeural";
  const locale = language === "en" ? "en-KE" : "sw-KE";

  if (!key) {
    return NextResponse.json({
      ok: false,
      provider: "azure",
      message:
        "Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION for sw-KE neural TTS.",
      voice,
    });
  }

  if (!text) {
    return NextResponse.json({ error: "text required" }, { status: 400 });
  }

  const ssml = `<speak version='1.0' xml:lang='${locale}'><voice xml:lang='${locale}' name='${voice}'>${escapeXml(
    text
  )}</voice></speak>`;

  const tokenRes = await fetch(
    `https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Length": "0",
      },
    }
  );

  if (!tokenRes.ok) {
    return NextResponse.json(
      { error: "Azure token failed", status: tokenRes.status },
      { status: 502 }
    );
  }

  const token = await tokenRes.text();
  const audioRes = await fetch(
    `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-16khz-128kbitrate-mono-mp3",
        "User-Agent": "gurunanak-ops-desk",
      },
      body: ssml,
    }
  );

  if (!audioRes.ok) {
    const detail = await audioRes.text();
    return NextResponse.json(
      { error: "Azure TTS failed", detail },
      { status: 502 }
    );
  }

  const buf = Buffer.from(await audioRes.arrayBuffer());
  return NextResponse.json({
    ok: true,
    provider: "azure",
    voice,
    audioBase64: buf.toString("base64"),
    mimeType: "audio/mpeg",
  });
}

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
