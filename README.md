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
| Authenticated real-time alerts (Socket.IO) | ✅ `backend/services/socketService.js` + frontend `SocketContext` |
| React frontend (responsive drawer, dark mode, charts, eMAR) | ✅ `frontend/src/` |
| Automated tests & GitHub Actions CI | ✅ `backend/tests/`, `frontend/src/utils/utils.test.js`, `.github/workflows/ci.yml` |
| Deployment guide & security notes | ✅ `DEPLOYMENT.md`, `SECURITY.md` |

## Quick start

### 1. Backend
```bash
cd backend
cp .env.example .env   # fill in MONGO_URI and JWT_SECRET at minimum
npm install
npm run seed           # optional: creates demo admin/nurse/student accounts + sample patients
npm run dev            # http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # leave VITE_API_URL blank locally to use the Vite /api dev proxy
npm install
npm run dev            # http://localhost:5173
```

### 3. Run tests & production build
```bash
npm test               # runs backend + frontend test suites
npm run build          # builds production frontend bundle
```

Register an account (nurse or student nurse) or sign in with a seeded demo
account (`admin@vitalcare.local` / `nurse@vitalcare.local`, password
`Password123!`), open a patient, then record a vital sign with an out-of-range
value (e.g. pulse `120` or SpO2 `89%`) to see the Alert Engine and Early
Warning Score fire in real time.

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
