require("dotenv").config();
const http = require("http");

const connectDB = require("./config/db");
const validateEnv = require("./config/env");
const { createApp } = require("./app");
const { initSocket } = require("./services/socketService");
const { runMissedDoseCheck } = require("./services/missedDoseService");

async function startServer() {
  validateEnv();
  await connectDB();

  const app = createApp();
  const server = http.createServer(app);

  // --- Socket.IO ---
  initSocket(server, process.env.CLIENT_URL || true);

  const PORT = process.env.PORT || 5000;
  const HOST = process.env.HOST || "0.0.0.0";
  server.listen(PORT, HOST, () => {
    console.log(
      `VitalCare API running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`
    );

    // Missed-dose scanner — ensure slots + flag overdue pending doses every 5 minutes
    const MISSED_DOSE_INTERVAL_MS = 5 * 60 * 1000;
    const runCheck = () =>
      runMissedDoseCheck().catch((err) => console.error("Missed-dose check failed:", err.message));
    const initTimer = setTimeout(runCheck, 15_000);
    const intervalTimer = setInterval(runCheck, MISSED_DOSE_INTERVAL_MS);
    initTimer.unref();
    intervalTimer.unref();
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
