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

## Better Kiswahili voice (optional)

`.env.local`:

```env
AZURE_SPEECH_KEY=...
AZURE_SPEECH_REGION=eastus
```

Without it, browser speech still talks.

## Hear caller audio with Paza (optional)

```env
HF_TOKEN=...
```

## Real phone dial later (optional)

Africa’s Talking or Twilio — see `AT_SETUP.md`. Not needed for the hackathon demo path.

## Demo flow

1. **Agent** → Book inbox / Call + book  
2. **Floor** → Check in → Consult → Lab → Result → Review → Rx → Dispense  
3. **Line** → see stage + people ahead  
4. **Brief** → one note  
5. **DB** → rows landed  
