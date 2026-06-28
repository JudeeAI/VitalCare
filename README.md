# VitalCare — AI-Powered Vital Signs Monitoring Dashboard

A full-stack MERN application for recording, monitoring, and analyzing patient
vital signs in real time, built for nurses, nursing students, and clinics.

## What's in this build

| Module | Status |
|---|---|
| Architecture & folder structure | ✅ `ARCHITECTURE.md` |
| Auth (register/login/JWT/RBAC/reset) | ✅ `backend/controllers/authController.js` |
| Patient management (CRUD, search, filter) | ✅ `backend/controllers/patientController.js` |
| Vitals + Alert Engine + EWS | ✅ `backend/controllers/vitalController.js`, `backend/services/alertEngine.js`, `backend/services/ewsService.js` |
| Alert Center | ✅ `backend/controllers/alertController.js` |
| Dashboard aggregation | ✅ `backend/controllers/dashboardController.js` |
| PDF / CSV reporting | ✅ `backend/services/reportService.js` |
| Email notifications (critical alerts) | ✅ `backend/services/emailService.js` |
| Real-time alerts (Socket.IO) | ✅ `backend/services/socketService.js` + frontend `SocketContext` |
| React frontend (routing, auth, dashboard, charts, dark mode) | ✅ `frontend/src/` |
| Deployment guide | ✅ `DEPLOYMENT.md` |
| Security notes | ✅ `SECURITY.md` |

## Quick start

### Backend
```bash
cd backend
cp .env.example .env   # fill in MONGO_URI and JWT_SECRET at minimum
npm install
npm run dev             # http://localhost:5000
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev             # http://localhost:5173
```

Register an account (nurse or student nurse), log in, create a patient, then
record a vital sign with an out-of-range value (e.g. pulse 120) to see the
Alert Engine and Early Warning Score fire in real time.

## Design system

The UI takes its visual language from a bedside monitor: a dark "bezel"
sidebar, IBM Plex Mono digital readouts for vital numbers, and five
monitor-channel accent colors (one per vital sign: BP, pulse, temperature,
respiratory rate, SpO2) used consistently across stat cards, forms, charts,
and alerts.

## Notes on the "AI" features

- **Early Warning Score** — a simplified NEWS2-style scoring model (clinical
  decision *support*, not a diagnostic tool — see the disclaimer in
  `backend/services/ewsService.js`).
- **Clinical insight / nursing notes** — currently a template-based generator
  (no external API call), so it works offline and has zero latency/cost. It's
  written as a drop-in function (`generateClinicalInsight`) so it can be
  swapped for a real LLM call later without changing the calling code.

## Folder structure

See `ARCHITECTURE.md` for the full breakdown of both `backend/` and `frontend/`.
