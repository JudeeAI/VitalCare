# VitalCare — AI-Powered Vital Signs & Medication Monitoring Dashboard

A full-stack MERN application for recording, monitoring, and analyzing patient
vital signs and scheduled medication administration in real time, built for
nurses, nursing students, and clinics.

## What's in this build

| Module | Status |
|---|---|
| Architecture & folder structure | ✅ `ARCHITECTURE.md` |
| Auth (register / login / JWT / RBAC / password reset) | ✅ `backend/controllers/authController.js`, `frontend/src/pages/ForgotPassword.jsx`, `frontend/src/pages/ResetPassword.jsx` |
| Patient management (CRUD, partial search, status filter, discharge) | ✅ `backend/controllers/patientController.js`, `frontend/src/pages/Patients.jsx`, `frontend/src/pages/PatientProfile.jsx` |
| Vitals + Alert Engine + NEWS2-style EWS | ✅ `backend/controllers/vitalController.js`, `backend/services/alertEngine.js`, `backend/services/ewsService.js` |
| Medication eMAR & missed-dose scanner | ✅ `backend/controllers/medicationController.js`, `backend/services/missedDoseService.js`, `frontend/src/components/medications/` |
| Alert Center (acknowledge / resolve + status sync) | ✅ `backend/controllers/alertController.js`, `backend/services/patientStatusService.js` |
| Dashboard live aggregation | ✅ `backend/controllers/dashboardController.js` |
| Authenticated PDF / CSV reporting | ✅ `backend/services/reportService.js`, `frontend/src/services/reportService.js` |
| Email notifications (critical alerts & password resets) | ✅ `backend/services/emailService.js` |
| Authenticated alert updates (20-second polling for serverless hosting) | ✅ `frontend/src/context/SocketContext.jsx` |
| Next.js app and same-origin API deployment | ✅ `app/`, `pages/api/`, `backend/` |
| React workspace (responsive drawer, dark mode, charts, eMAR) | ✅ `frontend/src/` |
| Automated tests & GitHub Actions CI | ✅ `backend/tests/`, `frontend/src/utils/utils.test.js`, `.github/workflows/ci.yml` |
| Deployment guide & security notes | ✅ `DEPLOYMENT.md`, `SECURITY.md` |

## Quick start

### 1. Configure the app
```bash
cp .env.example .env.local   # set MONGO_URI and JWT_SECRET
npm install
```

### 2. Run the full app
```bash
npm run dev                   # Next.js app + API at http://localhost:3000
```

### 3. Run tests & production build
```bash
npm test                      # backend + frontend utility suites
npm run build                 # production Next.js build
```

The Next.js API exposes the existing Express REST endpoints under `/api` and connects to MongoDB using `MONGO_URI`. The standalone Express server is still available with `npm --prefix backend run dev` for traditional local or long-running deployments. See `DEPLOYMENT.md` for Vercel and MongoDB Atlas setup.

Register an account (nurse or student nurse) or sign in with a seeded demo
account (`admin@vitalcare.local` / `nurse@vitalcare.local`, password
`Password123!`), open a patient, then record a vital sign with an out-of-range
value (e.g. pulse `120` or SpO2 `89%`) to see the Alert Engine and Early
Warning Score fire; serverless clients refresh alert views on a 20-second poll.

## Design system

The UI takes its visual language from a bedside monitor: a dark "bezel"
sidebar, IBM Plex Mono digital readouts for vital numbers, and five
monitor-channel accent colors (one per vital sign: BP, pulse, temperature,
respiratory rate, SpO2) used consistently across stat cards, forms, charts,
and alerts.

## Notes on the clinical decision-support features

- **Early Warning Score** — a simplified NEWS2-style scoring model including
  single-parameter extreme ("red score" = 3 points) escalation to medium risk
  (clinical decision *support*, not a diagnostic tool — see the disclaimer in
  `backend/services/ewsService.js`).
- **Clinical insight / nursing notes** — a deterministic template-based
  generator (`generateClinicalInsight`) that works offline with zero latency or
  external API cost, structured as a drop-in function that can be swapped for
  an LLM call if desired.
- **Medication scheduling & missed-dose scanner** — generates scheduled dose
  slots in the configured `WARD_TIMEZONE` and automatically raises warning or
  critical alerts when pending doses pass the 60-minute grace window.

## Folder structure

See `ARCHITECTURE.md` for the full breakdown of both `backend/` and `frontend/`.
