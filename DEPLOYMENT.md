# VitalCare — Next.js deployment guide

VitalCare can run as one Next.js deployment on Vercel. The Next.js app serves the existing React workspace and exposes the Express REST API through a serverless API handler. MongoDB Atlas remains the managed database; a separate Render API service is no longer required for the standard deployment.

## 1. MongoDB Atlas

1. Create a MongoDB Atlas cluster and a database user with read/write access to the VitalCare database.
2. Allow network access from the Vercel deployment. For a quick initial test, Atlas allows `0.0.0.0/0`; prefer Atlas network access controls or private networking for production where available.
3. Copy the connection string from **Connect → Drivers**. Set it as `MONGO_URI` in Vercel and in local `.env.local`.

## 2. Vercel

1. Import the repository as a Vercel project. Set **Root Directory** to the repository root (not `frontend` or `backend`).
2. Use the Next.js framework preset. Vercel should use `npm install` and `npm run build` from the root `package.json`.
3. Add these environment variables for Production and Preview as appropriate:
   - `MONGO_URI` — Atlas connection string.
   - `JWT_SECRET` — a random, high-entropy secret of at least 32 characters.
   - `JWT_EXPIRES_IN=7d`.
   - `NODE_ENV=production`.
   - `CLIENT_URL` — the exact public Vercel site origin, e.g. `https://vitalcare.example.com` (no trailing slash).
   - `WARD_TIMEZONE=Africa/Lagos` (or the timezone used by the ward).
   - `CRON_SECRET` — a separate random secret used to authorize the scheduled missed-dose scan.
   - Optional SMTP values from `backend/.env.example` for email notifications and password resets.
4. Deploy, then verify `https://<your-vercel-domain>/api/health` returns `{"status":"ok"}`. This health endpoint does not require a database connection; test account creation to verify Atlas connectivity and permissions.

All frontend REST requests use the same-origin `/api` path by default, so no `VITE_API_URL` needs to be set. Set `NEXT_PUBLIC_API_URL` only if you intentionally host the API on a different origin.

## 3. Scheduled and live updates

- Vercel Cron calls `/api/cron/missed-doses` every five minutes. Vercel supplies `Authorization: Bearer $CRON_SECRET`; the API rejects calls without the configured secret. Verify the Cron feature and schedule frequency available on your Vercel plan before relying on it clinically.
- Vercel serverless functions cannot keep a Socket.IO server alive. The client now polls the authenticated alerts endpoint every 20 seconds and refreshes dashboard, alert, and vital views. New alerts therefore appear on the next poll rather than through an immediate WebSocket push.
- The original Express server remains available for local development and traditional long-running hosting. It is not required for the Vercel API deployment.

## 4. Local development

1. Install dependencies from the repository root: `npm install`.
2. Copy `.env.example` to `.env.local` and set `MONGO_URI` and `JWT_SECRET`.
3. Run `npm run dev` and open `http://localhost:3000`.
4. Run checks with `npm test`; create a production build with `npm run build`.

If you need the standalone seed script, copy `backend/.env.example` to `backend/.env`, set the same database URI and JWT secret, and run `npm run seed` from the repository root.

## 5. Security and clinical notes

- Never commit `.env.local`, production database credentials, JWT secrets, or cron secrets.
- Configure Atlas access, backups, and user permissions according to your organization's security requirements.
- VitalCare supports clinical teams and is not a substitute for qualified clinical judgement. Validate database access, alert handling, scheduled jobs, and email delivery in your own deployment before clinical use.
