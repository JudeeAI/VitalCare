require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const validateEnv = require("./config/env");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const { initSocket } = require("./services/socketService");

const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const vitalRoutes = require("./routes/vitalRoutes");
const alertRoutes = require("./routes/alertRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const reportRoutes = require("./routes/reportRoutes");
const medicationRoutes = require("./routes/medicationRoutes");
const { runMissedDoseCheck } = require("./services/missedDoseService");

validateEnv();
connectDB();

const app = express();
const server = http.createServer(app);

// --- Security & core middleware ---
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(mongoSanitize());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

// Rate limit auth endpoints to slow brute-force attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: "Too many attempts, please try again later",
});
app.use("/api/auth", authLimiter);

// --- Routes ---
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/vitals", vitalRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/medications", medicationRoutes);

// --- Error handling ---
app.use(notFound);
app.use(errorHandler);

// --- Socket.IO ---
initSocket(server, process.env.CLIENT_URL || "http://localhost:5173");

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`VitalCare API running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);

  // Missed-dose scanner — ensure slots + flag overdue pending doses every 5 minutes
  const MISSED_DOSE_INTERVAL_MS = 5 * 60 * 1000;
  const runCheck = () =>
    runMissedDoseCheck().catch((err) => console.error("Missed-dose check failed:", err.message));
  setTimeout(runCheck, 15_000);
  setInterval(runCheck, MISSED_DOSE_INTERVAL_MS);
});
