# My Banking

Personal savings-account tracker. Next.js (static export) + Firebase Auth (Google) + Firestore, hosted on Firebase Hosting.

## Features
- Banks: create, edit, delete (a bank with accounts can't be deleted).
- Savings accounts: bank, account number (ID), original amount, annual interest rate, term (months), start date, profit amount.
  - Amounts are typed and shown as `100.000.000`.
  - **Profit to date** = `amount × rate% × days so far / 365`, counted from the start date to today (stops at maturity); recalculated live.
  - **Profit at maturity** uses the full term in days; tick **Enter manually** to type the bank's actual figure (profit to date is then spread evenly over the term).
  - Totals for principal, profit and amount at maturity, with a filter by bank.
- Each signed-in user only sees their own data (enforced in `firestore.rules`).
- Expense book (`/expenses/`): record spending and income (amount, category, date, note) month by month in a calendar (each day shows what was spent and earned; tap a day for its entries) or a list, with totals (income, spent, balance), spending by category (tap a category to filter), search, and entries grouped by day. Categories are built in (`src/lib/expenses.ts`).
- Lottery (xổ số kiến thiết miền Nam, `/lottery/`): add, edit and delete tickets (draw date, station, 6-digit number, quantity); each ticket shows whether it won, and the results tab shows each day (today and the last 6 days) for every station, or one station's last 5 draws. See [Lottery check](#lottery-check).

## Lottery check
- `.github/workflows/lottery-check.yml` runs `jobs/lottery-check.mts` when **cron-job.org** starts it after the 16:15 draw: set up three jobs that call `POST https://api.github.com/repos/thaivuong90/my-banking/actions/workflows/lottery-check.yml/dispatches` with body `{"ref":"main"}` at **16:45, 17:30 and 19:00** Asia/Ho_Chi_Minh (same token as the daily check). Every run is safe to repeat.
- It reads the results from minhngoc.net.vn (`jobs/lottery-source.mts`), only for the last 35 days (5 draws per station) and ticket days still missing, and stores each station in `lotteryResults/{date}_{station}`. A station is only stored when every prize tier has the expected numbers, so a page still being filled in is retried by the next run.
- The app checks tickets itself against those results (`checkTicket` in `src/lib/lottery.ts`: đặc biệt, phụ đặc biệt, khuyến khích, giải 1–8, for 10.000đ tickets).
- For yesterday's and today's tickets it sends one message per draw day: a short push to the phone and the full list to Telegram (if Telegram is on in the notification settings). Today's message waits until every ticket has its result. `pushLog/lottery_{owner}_{date}` stops it from being sent twice.
- Run by hand: Actions → *Lottery check* → Run workflow (tick *dry run* to only print, *force* to send again).
- If the site changes its layout, the log shows `incomplete` or `no results box`. Save the page from a browser and test the parser: `cd jobs && PARSE_FILE=page.html DATE=2026-12-23 npm run lottery-check`.

## Install on Android (PWA)
1. Deploy (`npm run deploy`), then open https://my-banking-1503.web.app in Chrome on the phone.
2. Menu ⋮ → **Install app** (or **Add to Home screen**).

The service worker (`public/sw.js`) caches the app so it opens offline, and Firestore's offline cache keeps your data on the device; changes made offline sync on reconnect. The service worker only registers in production builds, so `npm run dev` is unaffected. When you change `sw.js`, bump `CACHE` in it.

## Phone notifications (push)
No Firebase Blaze plan needed: the daily job runs on **GitHub Actions** (free).
- `.github/workflows/daily-check.yml` runs `jobs/daily-check.mts` when **cron-job.org** starts it every day at 07:15 Asia/Ho_Chi_Minh (it calls the GitHub API: `POST https://api.github.com/repos/thaivuong90/my-banking/actions/workflows/daily-check.yml/dispatches` with body `{"ref":"main"}` and a fine-grained token with *Actions: Read and write* on this repo only; GitHub's own `schedule:` proved unreliable), or on demand (Actions tab → *Daily maturity check* → **Run workflow**).
- The job creates due maturity notifications (same rules as the app: `maturityNotificationsFor` in `src/lib/profit.ts`) and sends a Web Push via FCM to the owner's `deviceTokens`; stale tokens are deleted.
- Once a day it sends **one summary** of every account maturing within 7 days or matured in the last 7 days (read or not): a short push to the phone and the full list to Telegram. Nothing is sent when no account is in that window. `pushLog/summary_{owner}_{date}` (private, service account only) stops later runs that day from sending it again. The app's bell still gets one notification per alert.
- **Notification settings** (bell → Notification settings, saved in `settings/{uid}`): **This device** turns phone (push) notifications on or off for the phone/browser you're using (other devices keep theirs); **Telegram** turns the Telegram summary on or off for the account. Bell alerts in the app are always on.
- `public/sw.js` shows the notification and opens the app on the account when tapped.

One-time setup:
1. Firebase console → Project settings → **Cloud Messaging** → Web Push certificates → **Generate key pair**; paste the key into `VAPID_KEY` in `src/lib/push.ts`, then `npm run deploy`.
2. Firebase console → Project settings → **Service accounts** → **Generate new private key**. In GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**: name `FIREBASE_SERVICE_ACCOUNT`, value = the whole JSON file. Then delete the downloaded file.
3. On the phone: open the installed app → bell → **Turn on**, and allow notifications.

Telegram (optional): the daily summary is also sent to a Telegram chat.
1. In Telegram, talk to **@BotFather** → `/newbot` → copy the bot token.
2. Open your new bot and press **Start** (send it any message).
3. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `"chat":{"id": …}`.
4. GitHub repo secrets: `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
5. Actions → *Daily maturity check* → Run workflow with the test box ticked.

Test locally (never commit the key): `cd jobs && npm ci`, then set `FIREBASE_SERVICE_ACCOUNT` to the JSON and `DRY_RUN=1`, and run `npm run daily-check`.

Push only works on the deployed site (not `npm run dev`).

## Firestore data
- `banks/{id}`: `ownerId`, `name`, `logoUrl` ("" = none, an https:// link, or an uploaded image resized to 128 px and stored as a data URL; Firebase Storage needs the Blaze plan, so it is not used), `createdAt`
- `accounts/{id}`: `ownerId`, `bankId`, `accountNumber`, `holderName` (real owner; empty = yours), `originalAmount`, `interestRate`, `termMonths`, `startDate` (YYYY-MM-DD), `profitAmount`, `profitOverridden`, `maturityDate`, `maturityOverridden`, `note`, `createdAt`
- `deviceTokens/{token}`: `ownerId`, `token`, `userAgent`, `updatedAt`.
- `notifications/{id}`: `ownerId`, `message`, `read`, `type` (error | info | warning), `createdAt`, `readAt`. Maturity alerts use the id `{accountId}_{maturityDate}_due` (warning, 7 days before) or `_matured` (error, on/after maturity), are created automatically and deleted with their account.
- `expenses/{id}`: `ownerId`, `type` (expense | income), `amount` (whole VND), `category` (code from `src/lib/expenses.ts`), `date` (YYYY-MM-DD), `note`, `createdAt`. Read a month at a time, using the composite index `ownerId` + `date` in `firestore.indexes.json`.
- `lotteryTickets/{id}`: `ownerId`, `drawDate` (YYYY-MM-DD), `province` (station code, e.g. `dong-nai`), `provinceName`, `number` (6 digits), `quantity`, `note`, `createdAt`.
- `lotteryResults/{date}_{station}`: `date`, `province`, `name`, `prizes` (`db`, `g1` … `g8`: lists of number strings), `source`, `fetchedAt`. Readable by any signed-in user; written only by the job.

## One-time Firebase setup (console)
1. **Authentication → Sign-in method → Google**: enable.
2. **Firestore Database**: create the database (production mode).
3. **Authentication → Settings → Authorized domains**: `localhost` and `my-banking-1503.web.app` are there by default.

## Develop
```bash
npm install
npm run dev        # http://localhost:3000
```

## Deploy
**Automatic:** every push to `main` runs `.github/workflows/deploy.yml` (lint → build → `firebase deploy --only hosting,firestore`), using the `FIREBASE_SERVICE_ACCOUNT` secret. Pushes that only touch `jobs/`, the daily-check workflow or `*.md` files don't redeploy. Run it by hand from Actions → *Deploy to Firebase* → **Run workflow**.

**Manual:**
```bash
npx firebase login   # once
npm run deploy       # builds to ./out, deploys Hosting + Firestore rules
```
Live at https://my-banking-1503.web.app
