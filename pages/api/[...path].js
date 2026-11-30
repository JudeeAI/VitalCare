const mongoose = require("mongoose");
const { createApp } = require("../../backend/app");

// A single Express app instance can serve all REST routes from a Next.js
// serverless function. Database connections are cached across warm invocations.
const expressApp = createApp();

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from the deployment environment");
  }

  if (!globalThis.vitalCareMongoConnection) {
    globalThis.vitalCareMongoConnection = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
      .catch((error) => {
        globalThis.vitalCareMongoConnection = null;
        throw error;
      });
  }
  await globalThis.vitalCareMongoConnection;
}

export default async function handler(req, res) {
  const routePath = (req.url || "").split("?")[0];
  if (req.method === "GET" && routePath === "/api/health") {
    return expressApp(req, res);
  }

  try {
    await connectDatabase();
    return expressApp(req, res);
  } catch (error) {
    console.error("VitalCare API could not connect to MongoDB:", error.message);
    return res.status(503).json({
      success: false,
      message: "The API database is unavailable. Check the server MONGO_URI configuration.",
    });
  }
}

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
};
