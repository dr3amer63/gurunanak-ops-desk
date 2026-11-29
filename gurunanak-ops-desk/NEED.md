# What you need

## Run demo today (minimum)

```bash
cd gurunanak-ops-desk
npm install
npm run dev
```

Open http://localhost:3000 → Desk → **Agent**

| Need | Required? |
|------|-----------|
| Node + npm | Yes |
| Mic permission in browser | Yes (for Call + book) |
| Synthea JSON (already in repo) | Yes |

Nothing else required for auto-book + browser call + floor/line/brief/DB.

## Voice stack (recommended)

`.env.local` at **project root** (not `src/`):

```env
AZURE_SPEECH_KEY=...
AZURE_SPEECH_REGION=southafricanorth
HF_TOKEN=hf_...
```

**Call + book flow:** mic 4s → **Paza** (hear) → **rules coordinator** (book) → **Azure** (speak).

Optional LLM (freer understanding of what was said):

```env
OPENAI_API_KEY=...
```

Without OpenAI, rules still coordinate booking (sukari/presha/clinic keywords).

## Real phone dial later (optional)

Africa’s Talking / Twilio — see `AT_SETUP.md`.

## Demo flow

1. **Agent** → Book inbox / Call + book  
2. **Floor** → Check in → Consult → Lab → Result → Review → Rx → Dispense  
3. **Line** → see stage + people ahead  
4. **Brief** → one note  
5. **DB** → rows landed  
