# VitalCare — Deployment Guide

## 1. MongoDB Atlas

1. Create a cluster at https://cloud.mongodb.com.
2. Database Access → add a user with a strong password (read/write to the `vitalcare` DB).
3. Network Access → allow Render's outbound IPs (or `0.0.0.0/0` during initial testing).
4. Copy your connection string from **Connect → Drivers** into `MONGO_URI` in the backend environment.

## 2. Backend — Render

1. Push the repository to GitHub and set Render's root directory to `backend`.
2. On Render: **New → Web Service** → connect the repo.
3. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Environment:** Node
4. Add environment variables matching `backend/.env.example`:
   `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `WARD_TIMEZONE` (e.g. `Africa/Lagos`), `NODE_ENV=production`, and optional `SMTP_*` / `ALERT_EMAIL_TO` vars for email notifications and password resets.
5. Deploy and note the Render URL, e.g. `https://vitalcare-api.onrender.com`.

## 3. Frontend — Vercel

1. On Vercel: **New Project** → import the repo → set root directory to `frontend`.
2. Framework preset: **Vite**.
3. Environment variables:
   - `VITE_API_URL` = `https://vitalcare-api.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://vitalcare-api.onrender.com`
4. Deploy and copy your Vercel URL (e.g. `https://vitalcare.vercel.app`).
5. On Render, set `CLIENT_URL` to that exact Vercel URL (no trailing slash), then redeploy the backend.

## 4. Cross-origin authentication & report downloads

- Every REST call, PDF/CSV report download (`Blob` request via Axios), and Socket.IO handshake sends the JWT explicitly via the `Authorization: Bearer` header / `socket.handshake.auth.token`, so cross-origin Vercel ↔ Render deployments work even when browsers block third-party cookies.
- The backend also sets an `httpOnly` cookie (`SameSite=None; Secure` in production by default, configurable via `COOKIE_SAMESITE`) and enables `app.set("trust proxy", 1)` so rate limiting and secure cookies behave accurately behind Render's load balancer.

## 5. Post-deploy checklist

- [ ] Run `npm run seed` once against production (or provision an admin account directly in MongoDB) and immediately rotate any demo passwords.
- [ ] Confirm `GET /api/health` returns `{ "status": "ok" }` on the live backend URL.
- [ ] Log in on the live frontend and confirm the dashboard loads and WebSocket connects.
- [ ] Record a test vital exceeding a threshold (e.g. pulse `120`) and confirm an alert fires in real time.
- [ ] Download a sample PDF and CSV report from the Reports page.
