import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MODEL = "microsoft/paza-whisper-large-v3-turbo";

async function infer(token: string, bytes: ArrayBuffer, contentType: string) {
  const endpoints = [
    `https://router.huggingface.co/hf-inference/models/${MODEL}`,
    `https://api-inference.huggingface.co/models/${MODEL}`,
  ];

  let lastErr = "";
  for (const url of endpoints) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": contentType || "audio/webm",
      },
      body: bytes,
    });
    if (res.ok) {
      const data = await res.json();
      const transcript =
        typeof data === "string"
          ? data
          : data.text || data.generated_text || JSON.stringify(data);
      return { ok: true as const, transcript: String(transcript) };
    }
    lastErr = await res.text();
    // Model loading
    if (res.status === 503) {
      return {
        ok: false as const,
        error: "Paza model is loading on Hugging Face — retry in ~20s",
        detail: lastErr,
      };
    }
  }
  return { ok: false as const, error: "Paza ASR failed", detail: lastErr };
}

export async function POST(req: Request) {
  const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;

  if (!token) {
    return NextResponse.json({
      ok: false,
      provider: "paza",
      transcript: "",
      message: "HF_TOKEN missing",
    });
  }

  try {
    const form = await req.formData();
    const file = form.get("audio");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "audio file required (field: audio)" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const result = await infer(token, bytes, file.type || "audio/webm");

    if (!result.ok) {
      return NextResponse.json(result, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      provider: "paza",
      model: MODEL,
      transcript: result.transcript,
      languageHint: "sw",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "ASR error" },
      { status: 500 }
    );
  }
}
