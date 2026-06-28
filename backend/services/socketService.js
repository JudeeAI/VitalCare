let ioInstance = null;

function initSocket(server, clientUrl) {
  const { Server } = require("socket.io");
  ioInstance = new Server(server, {
    cors: { origin: clientUrl, credentials: true },
  });

  ioInstance.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);
    socket.on("disconnect", () => console.log(`Socket disconnected: ${socket.id}`));
  });

  return ioInstance;
}

function emitNewAlert(alert) {
  if (ioInstance) ioInstance.emit("new_alert", alert);
}

function emitDashboardUpdate(payload) {
  if (ioInstance) ioInstance.emit("dashboard_update", payload);
}

module.exports = { initSocket, emitNewAlert, emitDashboardUpdate };
