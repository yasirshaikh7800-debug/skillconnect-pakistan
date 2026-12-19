# AGENTS.md — Base44 sandbox notes

## What runs here
`docker-compose.base44.yml` runs only the **school management app** (`frontend/` + `backend/`).
The pre-existing `apps/` directory (a Next.js + NestJS "SkillConnect" project) is unrelated to this
app and is **not** started by the sandbox compose file. Do not delete or modify it when working on
the school app.

Services:
- `mongo` — MongoDB 7, data in the `mongo_data` volume.
- `seed` — one-shot, idempotent (`node seed.js`): demo admin + 2 students with fees, attendance,
  results. `backend` waits for it with `condition: service_completed_successfully`.
- `backend` — `node --watch server.js` on host port 3000. Serves the JSON API under `/api/*`
  **and** the static site from `../frontend` (single origin, so no CORS/cookie setup).

## Fees module
- `POST /api/fees/add` (admin) creates a voucher and, for a new application number, the student
  record (parent phone required for reminders). `GET /api/fees` (admin) lists vouchers.
  `GET /api/fees/:appNo` is public (fee status for the payment page). `POST /api/fees/pay` marks a
  voucher paid: `method: "manual"` needs a parent/admin token, `razorpay-order` / `razorpay` use a
  verified Razorpay signature.
- Marking paid generates an A4 PDF with pdfkit into `backend/receipts/` (gitignored, created at
  runtime) and serves it at `/receipts/<file>.pdf`. The WhatsApp message carries that link.
- `backend/jobs/feeReminderJob.js` runs daily at 09:00 (`CRON_TIMEZONE`, default Asia/Karachi) and
  reminds unpaid vouchers due today or in exactly 3 days. Run it by hand with
  `docker compose -f docker-compose.base44.yml exec -T backend npm run remind`.
- WhatsApp uses Twilio when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_WHATSAPP_FROM`
  are set; otherwise the message is only logged as `[whatsapp:simulated]`. Razorpay stays disabled
  until `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` exist (test keys are fine). Both live in
  `/run/base44/app.env`, never in the repo.
- `PUBLIC_BASE_URL` is set in compose from the sandbox host so receipt links are absolute. It falls
  back to `http://localhost:<PORT>` when unset.

## Environment
- `.env.base44-defaults` (committed) holds local placeholders: `PORT`, `MONGODB_URI`,
  `JWT_EXPIRES_IN`, demo seed credentials.
- `JWT_SECRET` is a real secret delivered in `/run/base44/app.env` (listed last in `env_file`, so it
  wins). `server.js` exits fast with a clear message if it is missing — generate it with the
  platform secrets tool rather than adding it to compose.
- `backend/.env.example` documents the variables for a normal non-Docker local setup.

## Demo accounts (created by the seed)
- Admin: `admin` / `Admin@123`
- Parent: application `A-2024-001`, phone `0300-1234567` (second family: `A-2024-002` / `0321-9876543`)

## Verify it works
```bash
docker compose -f docker-compose.base44.yml up -d --build
curl -s localhost:3000/api/health            # {"status":"ok",...}
curl -s -X POST localhost:3000/api/auth/parent/login \
  -H 'Content-Type: application/json' \
  -d '{"applicationNumber":"A-2024-001","phone":"0300-1234567"}'   # returns a token
```
Then in the preview: sign in as the parent and open Fees / Attendance / Result, or sign in as the
admin and approve a pending application.

## Quirks
- The seed runs before the backend on every fresh `up`; it upserts, so it never duplicates data and
  never wipes existing records.
- Attendance seeding uses the last 40 school days (Monday-Saturday, Sunday off) relative to the seed
  run date, so the admin dashboard's "attendance today" is empty only when the seed ran on a Sunday.
- Approving an admission creates a `Student` record with the same application number, which is what
  enables that parent's portal login.
- Node/npm live only inside the containers; run tests/scripts with
  `docker compose -f docker-compose.base44.yml exec -T backend ...`.
