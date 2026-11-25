# CV Bot – WhatsApp CV builder (MVP)

A WhatsApp bot that interviews a job seeker in about 5 minutes and turns their answers into a professional one-page PDF CV. Claude rewrites rough answers ("i was working on the till…") into strong bullet points without inventing anything.

## What works now

- Full interview: name, contact, area, target job, education, up to 4 jobs (piece jobs and volunteering count), skills, languages, licence, availability, references
- AI polish with Claude (falls back to a plain template if no API key, so it never breaks)
- One-page PDF that auto-shrinks to fit, no photo or ID number (what SA HR expects)
- Payment step: `free`, `mock` (for testing) or `payfast`
- WhatsApp via Twilio, including voice notes (with an OpenAI key)
- Commands: `RESTART`, `DELETE` (erases everything, for POPIA), `CV` (resend link), `HELP`
- A local test chat that looks like WhatsApp, so you can try everything before paying for anything

## 1. Run it on your computer (5 minutes, no accounts needed)

1. Install Node.js 18 or newer from https://nodejs.org
2. Unzip this folder, open a terminal in it, then run:
   ```
   npm install
   cp .env.example .env      (on Windows: copy .env.example .env)
   npm start
   ```
3. Open http://localhost:3000 and chat with the bot. Click **New user** to start fresh.

In `mock` payment mode, the pay link marks the CV as paid without moving money, then gives you the PDF.

## 2. Turn on the AI

1. Create an API key at https://console.anthropic.com and add some credit.
2. Put it in `.env`: `ANTHROPIC_API_KEY=sk-ant-...`
3. Restart (`npm start`). The startup message should say `AI: Claude`.

`claude-haiku-5-5` is the default model: fast and cheap, a CV costs a fraction of a rand. Switch `ANTHROPIC_MODEL` if you want higher quality.

## 3. Connect WhatsApp (Meta Cloud API – recommended)

1. On developers.facebook.com create an app with the **Connect with customers through WhatsApp** use case.
2. Under **WhatsApp → API Setup**, copy the **Phone number ID** and generate an **access token**. Add your own number as a test recipient.
3. Add to `.env`:
   ```
   META_ACCESS_TOKEN=...
   META_PHONE_NUMBER_ID=...
   ```
4. Start the bot with `RUN-CV-BOT.bat` (Windows). It opens a free Cloudflare tunnel; the public address is saved in `tunnel.log`.
5. In Meta, **Configuration → Webhooks**: Callback URL `https://<tunnel-address>/meta`, Verify token `cvbot-verify`, then subscribe to the **messages** field.
6. Publish the app (Meta needs a privacy policy link: use `https://<your-address>/privacy`).
7. If the WhatsApp Business Account doesn't deliver messages, link it to the app: `POST /<WABA_ID>/subscribed_apps` in Graph API Explorer. Error **131031** in `logs/bot.log` means Meta locked the account; use a real SIM number instead of the test number.

The free tunnel address changes every restart, so the webhook must be updated each time until the bot is hosted somewhere permanent.

## 3b. Twilio (optional – trial accounts can only send Twilio's templates)

1. Sign up at https://www.twilio.com and open **Messaging → Try it out → Send a WhatsApp message**. Join the sandbox from your phone.
2. Make your computer reachable from the internet with ngrok: `npx ngrok http 3000`. Copy the `https://…ngrok…` URL.
3. In `.env` set:
   ```
   BASE_URL=https://your-ngrok-url
   TWILIO_ACCOUNT_SID=AC...
   TWILIO_AUTH_TOKEN=...
   TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
   ```
4. In the Twilio sandbox settings, set **When a message comes in** to `https://your-ngrok-url/whatsapp` (POST).
5. Restart and send "hi" to the sandbox number from WhatsApp.

For a real number, you need an approved WhatsApp Business sender (Twilio walks you through Meta's approval). Plan for 1–3 weeks.

**Voice notes:** add `OPENAI_API_KEY` to transcribe them. Test isiZulu, Sesotho and other languages with real users first, as accuracy varies.

## 4. Take real payments (PayFast)

1. Register at https://www.payfast.co.za (a sandbox account is free at https://sandbox.payfast.co.za).
2. In `.env`: `PAYMENT_MODE=payfast`, your merchant ID, key and passphrase, `PAYFAST_SANDBOX=true`.
3. Test a full payment in the sandbox. When PayFast confirms it, the bot sends the PDF on WhatsApp automatically.
4. Switch to `PAYFAST_SANDBOX=false` and your live details only after a sandbox payment has worked end to end.

> The PayFast code follows their documented signature and validation rules but has not been run against PayFast yet. Do a sandbox payment before going live.

## 5. Put it online (Render + Supabase, free to start)

1. **Supabase**: create a project, open **SQL Editor**, run `supabase/schema.sql`. From **Project Settings → API** copy the **Project URL** and the **service_role** key.
2. **Render**: **New → Blueprint**, pick this repo. Paste the secret values it asks for (Meta token, Phone number ID, Supabase URL and key). Render gives you a permanent address like `https://cv-bot-xxxx.onrender.com`.
3. In Meta: webhook Callback URL `https://<render-address>/meta` (verify token `cvbot-verify`), and app privacy policy URL `https://<render-address>/privacy`.
4. Stop the laptop version (close its windows) so only one copy is connected.

Free plan: the service sleeps after ~15 min idle, so the first reply can take ~1 minute; Supabase free projects pause after a week with no activity. Switch Render to **Starter** when real users arrive.

## 5b. Other hosts

Any Node host works: Render, Railway or Fly.io (free or ~R100/month to start). Set the same `.env` values there and point Twilio at `https://your-app/whatsapp`.

With `SUPABASE_URL` set, progress and CVs are stored in Supabase; without it they go to `data/sessions.json`. PDFs are drawn on request from the saved CV, so nothing depends on local files.

## Project layout

| File | What it does |
| --- | --- |
| `src/flow.js` | The questions, their order and the checks on each answer |
| `src/ai.js` | Claude prompt and the no-AI template fallback |
| `src/pdf.js` | The CV design |
| `src/payments.js` | Free / mock / PayFast payment links and confirmation |
| `src/meta.js` | WhatsApp via Meta Cloud API: webhook, delivery reports, sending |
| `src/whatsapp.js` | WhatsApp via Twilio (optional) |
| `src/logfile.js` | Saves everything the bot prints to `logs/bot.log` |
| `RUN-CV-BOT.bat` | Windows one-click start: bot + public tunnel |
| `src/store.js` | Saves each user's progress (Supabase, or a local JSON file) |
| `render.yaml` / `supabase/schema.sql` | Hosting setup and database table |
| `src/server.js` | Web server and all routes |
| `public/index.html` | Local WhatsApp-style test chat |
| `test/simulate.js` | Runs a full sample conversation: `npm run simulate` |

## Ideas for version 2

- Cover letter for a specific job (`LETTER cashier at Checkers`)
- Edit one section without restarting
- Questions in isiZulu, Sesotho and isiXhosa
- Opt-in searchable profiles for recruiters (the business-side revenue)
- Airtime payments via Flash or 1Voucher
