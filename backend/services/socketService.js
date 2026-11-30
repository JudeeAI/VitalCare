const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const User = require("../models/User");

let ioInstance = null;

function extractSocketToken(socket) {
  if (socket.handshake.auth && socket.handshake.auth.token) {
    return socket.handshake.auth.token;
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  const rawCookie = socket.handshake.headers?.cookie;
  if (rawCookie) {
    const parsed = cookie.parse(rawCookie);
    if (parsed.token) return parsed.token;
  }

  return null;
}

function initSocket(server, clientUrl) {
  const { Server } = require("socket.io");
  ioInstance = new Server(server, {
    cors: { origin: clientUrl, credentials: true },
  });

  // Require a valid, active user JWT before accepting a WebSocket connection
  ioInstance.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error("Authentication error: no token provided"));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("_id name role isActive");
      if (!user || !user.isActive) {
        return next(new Error("Authentication error: user unauthorized"));
      }
      socket.user = { id: String(user._id), name: user.name, role: user.role };
      return next();
    } catch {
      return next(new Error("Authentication error: invalid or expired token"));
    }
  });

  ioInstance.on("connection", (socket) => {
    socket.join("authenticated");
    socket.join(`role:${socket.user.role}`);
    if (process.env.NODE_ENV !== "test") {
      console.log(`Socket connected: ${socket.id} (${socket.user.role})`);
    }
    socket.on("disconnect", () => {
      if (process.env.NODE_ENV !== "test") {
        console.log(`Socket disconnected: ${socket.id}`);
      }
    });
  });

  return ioInstance;
}

function emitNewAlert(alert) {
  if (ioInstance) ioInstance.to("authenticated").emit("new_alert", alert);
}

function emitDashboardUpdate(payload) {
  if (ioInstance) ioInstance.to("authenticated").emit("dashboard_update", payload);
}

module.exports = { initSocket, emitNewAlert, emitDashboardUpdate, extractSocketToken };
