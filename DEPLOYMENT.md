# VitalCare — Deployment Guide

## 1. MongoDB Atlas

1. Create a free cluster at https://cloud.mongodb.com.
2. Database Access → add a user with a strong password (read/write to the `vitalcare` DB).
3. Network Access → add `0.0.0.0/0` for now (or Render's static outbound IPs once you have them, for tighter security).
4. Get your connection string from **Connect → Drivers** and drop it into `MONGO_URI` in the backend `.env`.

## 2. Backend — Render

1. Push the `backend/` folder to a GitHub repo (or push the whole `vitalcare/` monorepo and set Render's root directory to `backend`).
2. On Render: **New → Web Service** → connect the repo.
3. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Environment:** Node
4. Add environment variables (Settings → Environment) matching `.env.example`:
   `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `NODE_ENV=production`, and the `SMTP_*` / `ALERT_EMAIL_TO` vars if you want email alerts.
5. Deploy. Note the Render URL, e.g. `https://vitalcare-api.onrender.com` — you'll need it for the frontend.
6. Render's free tier spins down on inactivity; the first request after idle will be slow. Upgrade to a paid instance for production/clinical use.

## 3. Frontend — Vercel

1. Push `frontend/` to GitHub (same repo is fine; set Vercel's root directory to `frontend`).
2. On Vercel: **New Project** → import the repo → root directory `frontend`.
3. Framework preset: **Vite**.
4. Environment variables:
   - `VITE_API_URL` = `https://vitalcare-api.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://vitalcare-api.onrender.com`
5. Deploy. Vercel gives you a `https://vitalcare.vercel.app`-style URL.
6. Go back to Render and set `CLIENT_URL` to that exact Vercel URL (needed for CORS + cookies + Socket.IO), then redeploy the backend.

## 4. Cross-origin cookie note

The JWT is set as an `httpOnly` cookie. For the cookie to work across the Vercel ↔ Render origins in production, the backend's cookie options already use `sameSite: "lax"` and `secure: true` when `NODE_ENV=production`. If you see login working but subsequent requests failing as unauthenticated, double check:
- Both URLs use HTTPS (Vercel and Render both do by default).
- `CLIENT_URL` on Render exactly matches the Vercel deployment URL (no trailing slash).

The frontend also stores the JWT in `localStorage` and sends it as a Bearer token on every request — this is the primary auth path and works regardless of cookie/CORS quirks. The cookie exists for convenience (e.g. PDF/CSV report downloads opened in a new tab, which can't carry a custom header).

## 5. Post-deploy checklist

- [ ] Register an admin account directly in the database (the public `/register` endpoint only allows `nurse`/`student_nurse` — see Security Notes below) or temporarily relax that restriction, register, then re-tighten it.
- [ ] Confirm `GET /api/health` returns `{ status: "ok" }` on the live backend URL.
- [ ] Log in on the live frontend and confirm the dashboard loads.
- [ ] Record a test vital with values that exceed a threshold (e.g. pulse 120) and confirm an alert appears in the Alert Center and a toast fires in real time.
- [ ] Download a sample PDF/CSV report from the Reports page.
