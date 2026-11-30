# VitalCare — Architecture & Folder Structure

## High-level architecture

```
┌──────────────────────────────┐     HTTPS / same-origin /api      ┌─────────────────┐
│ Next.js on Vercel            │ <────────────────────────────────> │ MongoDB Atlas   │
│ • client-rendered React UI   │       Mongoose (cached connects)   │                 │
│ • Express REST API adapter   │                                     │                 │
│ • Vercel Cron endpoint       │                                     │                 │
└──────────────────────────────┘                                     └─────────────────┘
```

- **Application host:** Next.js serves the public landing page and existing authenticated React workspace. The existing workspace is kept client-rendered (it uses React Router and browser storage) while the deployment moves to Next.js.
- **API:** `pages/api/[...path].js` adapts the existing Express app to a same-origin Next.js serverless function. It keeps the current routes, validation, controllers, middleware, models, and services; each API invocation reuses a warm Mongoose connection where possible. No separate Render API is needed for the standard Vercel setup.
- **Database:** MongoDB Atlas stores users, patients, vitals, alerts, medications, and dose logs.
- **Updates:** Vercel functions cannot host a long-lived Socket.IO server, so the browser polls authenticated alerts every 20 seconds and refreshes the current dashboard/vitals/alerts view. The original Socket.IO server remains available for traditional long-running deployments.
- **Scheduled medication checks:** `/api/cron/missed-doses` is protected by `CRON_SECRET` and configured in `vercel.json` to run every five minutes. Confirm your Vercel plan supports that schedule before relying on it clinically.

## Key files

```
VitalCare/
├── app/
│   ├── layout.jsx                 # Next.js document, global styles, metadata
│   ├── VitalCareShell.jsx          # Client-only bridge for existing React Router workspace
│   └── [[...route]]/page.jsx      # Public catch-all page entry
├── pages/api/[...path].js         # Express API adapter + cached MongoDB connection
├── public/images/                 # Landing page carousel photos
├── backend/
│   ├── app.js                     # Express app factory and Vercel Cron endpoint
│   ├── server.js                  # Optional long-running API + Socket.IO + local scheduler
│   ├── routes/                    # Auth, patients, vitals, alerts, dashboard, reports, medications
│   ├── controllers/               # Request handlers
│   ├── services/                  # Alert/EWS, eMAR, reporting, mail, Socket.IO
│   ├── models/                    # Mongoose schemas
│   └── tests/                     # API validation, clinical engine, and security tests
├── frontend/src/
│   ├── App.jsx                    # Existing React Router route tree
│   ├── pages/                     # Landing, auth, dashboard, patient, vitals, alerts, reports
│   ├── components/                # Reusable clinical UI
│   ├── context/                   # Auth, theme, and polling-based update context
│   ├── services/                  # Axios REST service clients
│   └── utils/                     # Formatting, severity helpers, unit tests
├── package.json                   # Root Next.js scripts and shared dependencies
├── vercel.json                    # Missed-dose scheduled function
├── next.config.mjs
├── DEPLOYMENT.md
└── .env.example
```

See `DEPLOYMENT.md` for local setup, Vercel configuration, Atlas access, and operational checks.
