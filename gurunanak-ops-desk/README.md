# Guru Nanak Ops Desk

Front desk & outreach MVP for **Guru Nanak Hospital**.

One shared status board for:

1. **Booking inbox** — phone / online / WhatsApp requests in English or Kiswahili; staff see free slots and confirm  
2. **Camp-to-clinic pipeline** — diabetes & blood pressure camp referrals tracked from referred → attended  
3. **Result journey** — reception lookup with latest step + delayed/missing flags  

## Quick start

```bash
cd gurunanak-ops-desk
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Demo data persists in the browser (`localStorage`). Use **Reset demo** to restore seed data. Toggle **Kiswahili / English** in the header.

## What’s included

| Area | What staff can do |
|------|-------------------|
| Landing (`/`) | Plain-language intro to the system with links into the demo |
| Overview (`/dashboard`) | Open bookings, waiting referrals, stuck results at a glance |
| Bookings | Log phone requests, confirm against free slots, SMS preview (EN/SW) |
| Camps | Urgency-sorted outreach queue with full lifecycle actions |
| Results | Search by name / phone / receipt; see step timeline + age flags |

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript  
- Tailwind CSS  
- Client-side store with seed data (ready to swap for Supabase / HIS later)

## Suggested next steps

- Wire SMS / WhatsApp (Africa’s Talking, Twilio, or Meta Cloud API)  
- Replace local store with Supabase + role-based auth  
- Connect slots & results to the hospital HIS / LIS  
- Add SLA timers (e.g. critical camp referrals within 24–48h)

## Project layout

```
src/
  app/           # Landing page (/) + (desk)/ group: dashboard, bookings, camps, results
  components/    # Shell, badges
  lib/           # types, seed data, i18n, format helpers, store
```
