import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Paza ASR proxy. With HF_TOKEN, calls Hugging Face Inference for
 * microsoft/paza-whisper-large-v3-turbo. Without keys, returns a clear demo stub.
 */
export async function POST(req: Request) {
  const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
  const contentType = req.headers.get("content-type") || "";

  if (!token) {
    return NextResponse.json({
      ok: false,
      provider: "paza",
      transcript: "",
      languageHint: "sw",
      message:
        "Set HF_TOKEN to use microsoft/paza-whisper-large-v3-turbo. Demo can type Kiswahili instead.",
    });
  }

  try {
    const form = contentType.includes("multipart/form-data")
      ? await req.formData()
      : null;
    const file = form?.get("audio");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "audio file required (multipart field: audio)" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const res = await fetch(
      "https://api-inference.huggingface.co/models/microsoft/paza-whisper-large-v3-turbo",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": file.type || "audio/wav",
        },
        body: bytes,
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: "Paza ASR failed", detail: errText },
        { status: 502 }
      );
    }

    const data = await res.json();
    const transcript =
      typeof data === "string"
        ? data
        : data.text || data.generated_text || JSON.stringify(data);

    return NextResponse.json({
      ok: true,
      provider: "paza",
      model: "microsoft/paza-whisper-large-v3-turbo",
      transcript,
      languageHint: "sw",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "ASR error" },
      { status: 500 }
    );
  }
}
