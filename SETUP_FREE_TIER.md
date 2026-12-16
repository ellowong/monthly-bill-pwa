# Free-Tier Deployment Guide (GitHub + Supabase + Vercel)

This PWA works immediately in **Local Device Mode** with no setup. To unlock **Family Invite Link Sync**, **Phone Web Push**, and **Daily Missed-Bill Alerts**, follow these free-tier steps:

---

## 1. Supabase (Free Tier Database & Realtime Sync)
1. Sign up at [supabase.com](https://supabase.com) and create a new **Free** project.
2. Open **SQL Editor** in the Supabase dashboard, paste the entire contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

> Note: Supabase Free pauses projects after 7 days of zero activity. Because Vercel's daily reminder cron queries Supabase every morning at 9:00 AM (`UTC+8`), your database stays active automatically.

---

## 2. Generate Free Web Push VAPID Keys
Run this once inside your project terminal:
```bash
npx web-push generate-vapid-keys
```
Copy the printed keys into:
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (e.g., `mailto:you@example.com`)

---

## 3. GitHub + Vercel (Free HTTPS Hosting & Daily Cron)
1. Push this project folder to a new repository on [github.com](https://github.com).
2. Sign in to [vercel.com](https://vercel.com) with GitHub and import your repository.
3. Add all environment variables from `.env.example` in **Vercel Project → Settings → Environment Variables** (including a random `CRON_SECRET`).
4. Click **Deploy**. `vercel.json` automatically configures the daily 9:00 AM (`UTC+8`) check at `/api/cron/daily-reminders`.

---

## 4. Optional Telegram Family Alerts (100% Free)
1. Open Telegram and message `@BotFather` → `/newbot` to get your **Bot Token**.
2. Send any message to your new bot (or add it to a family group), then open `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` to find your **Chat ID**.
3. Paste both into **Settings → Optional Telegram Family Alerts** inside the PWA and tap **Send Test Alert**.

---

## 5. Install on Phones
- **iPhone (Safari):** Open the deployed Vercel URL → tap **Share** → **Add to Home Screen**. Open the app from the Home Screen, then enable **Phone Push Notifications** in Settings.
- **Android (Chrome):** Open the URL → tap **Install App** (or Chrome menu → **Add to Home screen**).
- **Family Sharing:** Tap **Settings → Copy Link** and send the invite link to your family members so every phone stays in sync.
