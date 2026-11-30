# VitalCare — Architecture & Folder Structure

## 1. High-Level Architecture

```
┌─────────────────┐      HTTPS/REST       ┌──────────────────┐      Mongoose      ┌─────────────┐
│   React Client  │ <───────────────────> │  Express API     │ <────────────────> │  MongoDB    │
│   (Vercel)      │     + Socket.IO       │  (Render)        │                    │  Atlas      │
└─────────────────┘                       └──────────────────┘                    └─────────────┘
        │                                          │
        │  JWT Bearer header + httpOnly cookie     │
        └──────────────────────────────────────────┘
```

- **Frontend**: React 18 + Vite SPA, Context API for auth/theme/socket state, Axios instance with interceptors (and Blob downloads for authenticated PDF/CSV exports), Recharts for trend visualization, Socket.IO client with JWT handshake authentication for live alerts and ward updates.
- **Backend**: Express REST API (`app.js` + `server.js`), layered as Routes → Validation → Controllers → Services → Models. JWT auth + RBAC middleware gates every protected route. Synchronous **Alert Engine** + **NEWS2-style EWS** services evaluate every vital write/update, and a background **Missed-Dose Scanner** checks active medication schedules every 5 minutes.
- **Database**: MongoDB, 6 collections (`Users`, `Patients`, `Vitals`, `Alerts`, `Medications`, `DoseLogs`), referenced via `ObjectId` with cascading cleanup on patient deletion.

## 2. Folder Structure

```
VitalCare/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Automated backend/frontend tests + Vite build
├── backend/
│   ├── config/
│   │   ├── db.js                  # Mongoose connection
│   │   └── env.js                 # Centralized env var validator
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── patientController.js
│   │   ├── vitalController.js
│   │   ├── medicationController.js
│   │   ├── alertController.js
│   │   ├── dashboardController.js
│   │   └── reportController.js
│   ├── middleware/
│   │   ├── authMiddleware.js      # Verifies JWT (Bearer or cookie)
│   │   ├── roleMiddleware.js      # RBAC guard (admin / nurse / student_nurse)
│   │   ├── errorMiddleware.js     # Centralized error handler
│   │   └── validateMiddleware.js  # Request validation (express-validator)
│   ├── models/
│   │   ├── User.js
│   │   ├── Patient.js
│   │   ├── Vital.js
│   │   ├── Medication.js
│   │   ├── DoseLog.js
│   │   └── Alert.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── patientRoutes.js
│   │   ├── vitalRoutes.js
│   │   ├── medicationRoutes.js
│   │   ├── alertRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── reportRoutes.js
│   ├── scripts/
│   │   └── seed.js                # Demo accounts + sample clinical records
│   ├── services/
│   │   ├── alertEngine.js         # Threshold logic + severity classification
│   │   ├── ewsService.js          # Early Warning Score + clinical insight generator
│   │   ├── missedDoseService.js   # Timezone-aware eMAR slot scheduler + overdue detector
│   │   ├── patientStatusService.js# Syncs patient active/critical status with open alerts
│   │   ├── emailService.js        # Nodemailer alerts & password reset emails
│   │   ├── reportService.js       # PDFKit reports & formula-safe CSV exports
│   │   └── socketService.js       # JWT-authenticated Socket.IO server & emitters
│   ├── tests/
│   │   ├── apiValidation.test.js
│   │   ├── clinicalEngine.test.js
│   │   └── servicesAndSecurity.test.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   └── apiResponse.js
│   ├── .env.example
│   ├── app.js                     # Express app factory (testable without opening ports)
│   ├── server.js                  # HTTP + Socket.IO entrypoint & background interval
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/ (AppLayout, Sidebar, Topbar, ProtectedRoute)
│   │   │   ├── patients/ (PatientForm, PatientTable)
│   │   │   ├── vitals/ (VitalForm, VitalTable, VitalTrendChart)
│   │   │   ├── medications/ (MedicationForm, MedicationList)
│   │   │   ├── alerts/ (AlertList)
│   │   │   └── dashboard/ (StatCard, RecentList)
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx / Register.jsx / ForgotPassword.jsx / ResetPassword.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Patients.jsx / PatientProfile.jsx
│   │   │   ├── Vitals.jsx
│   │   │   ├── Alerts.jsx
│   │   │   ├── Reports.jsx
│   │   │   └── NotFound.jsx
│   │   ├── context/ (AuthContext.jsx, ThemeContext.jsx, SocketContext.jsx)
│   │   ├── services/ (api.js, authService.js, patientService.js, vitalService.js, medicationService.js, alertService.js, dashboardService.js, reportService.js)
│   │   ├── utils/ (formatDate.js, severityColors.js, utils.test.js)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── ARCHITECTURE.md
├── DEPLOYMENT.md
├── README.md
└── SECURITY.md
```
