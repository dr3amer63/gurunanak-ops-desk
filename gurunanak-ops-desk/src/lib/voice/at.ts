export function atConfigured() {
  return Boolean(
    process.env.AT_USERNAME &&
      process.env.AT_API_KEY &&
      process.env.AT_VOICE_NUMBER
  );
}

export function speechConfigured() {
  return {
    paza: Boolean(process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY),
    azureTts: Boolean(process.env.AZURE_SPEECH_KEY),
    africastalking: atConfigured(),
  };
}

export function xmlResponse(body: string) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${body}</Response>`;
}

export function say(text: string, _language: "en" | "sw" = "sw") {
  // Africa's Talking Say; Swahili text still helps even if voice engine is limited
  void _language;
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<Say>${escaped}</Say>`;
}

export function getDigits(opts: {
  callbackUrl: string;
  prompt: string;
  numDigits?: number;
  timeout?: number;
}) {
  return `<GetDigits timeout="${opts.timeout ?? 45}" finishOnKey="#" callbackUrl="${opts.callbackUrl}" numDigits="${opts.numDigits ?? 1}">${say(opts.prompt)}</GetDigits>`;
}

export function play(url: string) {
  return `<Play url="${url}"/>`;
}

/** Place outbound call via Africa's Talking Voice API */
export async function placeOutboundCall(opts: {
  to: string;
  clientRequestId: string;
  answerUrl: string;
}) {
  if (!atConfigured()) {
    throw new Error(
      "Africa's Talking not configured. Set AT_USERNAME, AT_API_KEY, AT_VOICE_NUMBER"
    );
  }

  const username = process.env.AT_USERNAME!;
  const apiKey = process.env.AT_API_KEY!;
  const from = process.env.AT_VOICE_NUMBER!;

  const params = new URLSearchParams({
    username,
    from,
    clientRequestId: opts.clientRequestId,
  });
  // AT expects repeated `to` for multiple; single number:
  params.append("to", opts.to);

  // Some AT setups use call with answerUrl via queue - for Voice API:
  const res = await fetch("https://voice.africastalking.com/call", {
    method: "POST",
    headers: {
      apiKey,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: params.toString(),
  });

  const text = await res.text();
  let data: unknown = text;
  try {
    data = JSON.parse(text);
  } catch {
    /* keep text */
  }

  if (!res.ok) {
    throw new Error(`AT call failed: ${res.status} ${text}`);
  }

  return data;
}

export function publicBaseUrl(req: Request) {
  const env = process.env.APP_BASE_URL;
  if (env) return env.replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  if (!host) return "http://localhost:3000";
  return `${proto}://${host}`;
}
