const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const crypto = require("crypto");
const { runMissedDoseCheck } = require("./services/missedDoseService");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const vitalRoutes = require("./routes/vitalRoutes");
const alertRoutes = require("./routes/alertRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const reportRoutes = require("./routes/reportRoutes");
const medicationRoutes = require("./routes/medicationRoutes");

function createApp() {
  const app = express();

  // Trust first reverse proxy (Render / nginx / Cloudflare) so rate-limiting & secure cookies work accurately
  app.set("trust proxy", 1);

  // --- Security & core middleware ---
  app.use(helmet());
  const allowedOrigin = process.env.CLIENT_URL || true;
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  if (process.env.NODE_ENV !== "test") {
    app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
  }

  // --- Routes ---
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/patients", patientRoutes);
  app.use("/api/vitals", vitalRoutes);
  app.use("/api/alerts", alertRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/medications", medicationRoutes);

  // Vercel Cron calls this route with Authorization: Bearer $CRON_SECRET.
  // Keeping the scheduled missed-dose scan request-driven avoids relying on a
  // long-lived process inside a serverless deployment.
  app.get("/api/cron/missed-doses", async (req, res, next) => {
    const expected = process.env.CRON_SECRET;
    const supplied = req.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1] || "";
    if (!expected) return res.status(503).json({ success: false, message: "CRON_SECRET is not configured" });

    const expectedBuffer = Buffer.from(expected);
    const suppliedBuffer = Buffer.from(supplied);
    if (
      expectedBuffer.length !== suppliedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, suppliedBuffer)
    ) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    try {
      const result = await runMissedDoseCheck();
      return res.status(200).json({ success: true, ...result });
    } catch (error) {
      return next(error);
    }
  });

  // --- Error handling ---
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
