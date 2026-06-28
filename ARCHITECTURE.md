# VitalCare — Architecture & Folder Structure

## 1. High-Level Architecture

```
┌─────────────────┐      HTTPS/REST       ┌──────────────────┐      Mongoose      ┌─────────────┐
│   React Client    │ <───────────────────> │  Express API      │ <────────────────> │  MongoDB     │
│   (Vercel)         │     + Socket.IO       │  (Render)          │                     │  Atlas       │
└─────────────────┘                       └──────────────────┘                     └─────────────┘
        │                                          │
        │  JWT in httpOnly cookie / Bearer header  │
        └──────────────────────────────────────────┘
```

- **Frontend**: React SPA, Context API for auth/theme state, Axios instance with interceptors, Recharts for trend visualization, Socket.IO client for live alerts.
- **Backend**: Express REST API, layered as Routes → Controllers → Services → Models. JWT auth + RBAC middleware gates every protected route. An **Alert Engine service** runs synchronously after every vital-sign write to classify severity and emit Socket.IO events.
- **Database**: MongoDB Atlas, 4 core collections (Users, Patients, Vitals, Alerts), referenced via ObjectId.

## 2. Folder Structure

```
vitalcare/
├── backend/
│   ├── config/
│   │   ├── db.js                 # Mongoose connection
│   │   └── env.js                # centralized env var loader/validator
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── patientController.js
│   │   ├── vitalController.js
│   │   ├── alertController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── authMiddleware.js      # verifies JWT
│   │   ├── roleMiddleware.js      # RBAC guard
│   │   ├── errorMiddleware.js     # centralized error handler
│   │   └── validateMiddleware.js  # request validation (express-validator)
│   ├── models/
│   │   ├── User.js
│   │   ├── Patient.js
│   │   ├── Vital.js
│   │   └── Alert.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── patientRoutes.js
│   │   ├── vitalRoutes.js
│   │   ├── alertRoutes.js
│   │   └── dashboardRoutes.js
│   ├── services/
│   │   ├── alertEngine.js         # threshold logic + severity classification
│   │   ├── ewsService.js          # Early Warning Score calculator
│   │   ├── reportService.js       # PDF/CSV generation
│   │   └── socketService.js       # Socket.IO emitters
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── asyncHandler.js
│   │   └── apiResponse.js
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/ (Sidebar, Topbar, ProtectedRoute)
│   │   │   ├── patients/ (PatientCard, PatientForm, PatientTable)
│   │   │   ├── vitals/ (VitalForm, VitalTable, VitalTrendChart)
│   │   │   ├── alerts/ (AlertList, AlertBadge, AlertCenter)
│   │   │   └── dashboard/ (StatCard, RecentList)
│   │   ├── pages/
│   │   │   ├── Login.jsx / Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Patients.jsx / PatientProfile.jsx
│   │   │   ├── Vitals.jsx
│   │   │   ├── Alerts.jsx
│   │   │   └── Reports.jsx
│   │   ├── context/ (AuthContext.jsx, ThemeContext.jsx, SocketContext.jsx)
│   │   ├── services/ (api.js, authService.js, patientService.js, vitalService.js)
│   │   ├── utils/ (formatDate.js, severityColors.js)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tailwind.config.js
│   └── package.json
│
└── ARCHITECTURE.md
```

## 3. Build Order (module by module)
1. Architecture + folder structure ✅ (this file)
2. Database models & schemas
3. Auth module (register/login/JWT/RBAC)
4. Patient management module
5. Vitals module + Alert Engine + EWS
6. Dashboard aggregation APIs
7. Frontend scaffold (routing, auth context, protected routes)
8. Charts & patient profile UI
9. Reporting (PDF/CSV)
10. Real-time (Socket.IO) + deployment guide

This document and the backend (steps 2–6) are delivered now. Say "continue" and I'll build the frontend (7–8) and reporting/real-time (9–10) next — each is sizable enough to warrant its own pass.
