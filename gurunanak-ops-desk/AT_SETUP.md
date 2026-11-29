# Africa's Talking — what you need for live calls (v2)

Voice has **no working sandbox**. Test numbers are real calls and cost real money.

## 1. Account checklist

1. Create account: [africastalking.com](https://africastalking.com)
2. Verify email / complete profile
3. Create an **App** in the dashboard
4. Copy:
   - **Username** (app username)
   - **API Key** (generate under Settings / API Key)
5. Under **Voice → Request**, request a **regular / test virtual number** for Kenya
6. Top up **Stash** (M-Pesa B2B Paybill `525900`, account `your_username.api`) — voice needs credit

## 2. Put keys in the app

Create `gurunanak-ops-desk/.env.local`:

```env
AT_USERNAME=your_app_username
AT_API_KEY=your_api_key
AT_VOICE_NUMBER=+2547XXXXXXXX

# Public HTTPS URL Africa's Talking can reach (required)
APP_BASE_URL=https://xxxx.ngrok-free.app

# Optional but recommended for browser TTS / Paza ASR
AZURE_SPEECH_KEY=
AZURE_SPEECH_REGION=eastus
HF_TOKEN=
```

Restart `npm run dev` after saving.

## 3. Expose localhost

```bash
ngrok http 3000
```

Set `APP_BASE_URL` to the ngrok HTTPS URL.

## 4. Wire the voice number callback

In AT dashboard → your Voice number → **Callback URL**:

```text
https://YOUR_PUBLIC_HOST/api/voice/at/answer
```

Optional events URL (status only):

```text
https://YOUR_PUBLIC_HOST/api/voice/status
```

## 5. What the agent does on a call (fully automated)

1. Staff clicks **Auto-book + dial oldest referral** (or inbound caller rings the AT number)
2. System picks the **best rule-based slot** and writes booking + call session to the DB
3. Call connects → AT hits `/api/voice/at/answer`
4. Agent **speaks the confirmed time** in Kiswahili/English and hangs up  
   - No staff confirm buttons  
   - No patient keypad menu (auto-assigned)

## 6. Verify

- Open `/agent` — chips should show **Africa's Talking: ready to dial**
- Open `/db` after a run — `bookings`, `call_sessions`, `outreach_feedback` rows appear
- Your phone should ring when dialing a real `+254…` referral number

## Costs (approx, verify on AT pricing)

- Virtual number: setup + monthly fee  
- Outbound Kenya: per-minute charge  
- Keep tests short; dial your own handset first

## If dial fails

| Symptom | Fix |
|---------|-----|
| `Africa's Talking not configured` | Missing `AT_*` in `.env.local` / forgot restart |
| AT 401 / auth | Wrong username or API key for that app |
| Call never hits answer URL | `APP_BASE_URL` not public / wrong callback on number |
| “Network technical problems” | Callback must return Voice XML quickly over HTTPS |
