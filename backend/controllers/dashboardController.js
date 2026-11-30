const asyncHandler = require("express-async-handler");
const Patient = require("../models/Patient");
const Vital = require("../models/Vital");
const Alert = require("../models/Alert");
const apiResponse = require("../utils/apiResponse");
const { startOfDay } = require("../services/missedDoseService");

// @desc    Get aggregate stats + widgets for the main dashboard
// @route   GET /api/dashboard
// @access  All authenticated roles
const getDashboardStats = asyncHandler(async (req, res) => {
  const startOfToday = startOfDay(new Date());

  const [
    totalPatients,
    activePatients,
    criticalPatients,
    alertsToday,
    recentPatients,
    recentVitals,
    latestAlerts,
    avgVitalsAgg,
    wardDistribution,
    alertSeverityDistribution,
  ] = await Promise.all([
    Patient.countDocuments(),
    Patient.countDocuments({ status: "active" }),
    Patient.countDocuments({ status: "critical" }),
    Alert.countDocuments({ createdAt: { $gte: startOfToday } }),
    Patient.find().sort({ createdAt: -1 }).limit(5),
    Vital.find().sort({ recordedAt: -1 }).limit(5).populate("patientId", "fullName"),
    Alert.find().sort({ createdAt: -1 }).limit(5).populate("patientId", "fullName"),
    Vital.aggregate([
      {
        $group: {
          _id: null,
          avgTemperature: { $avg: "$temperature" },
          avgPulse: { $avg: "$pulse" },
          avgSystolicBP: { $avg: "$systolicBP" },
          avgDiastolicBP: { $avg: "$diastolicBP" },
        },
      },
    ]),
    Patient.aggregate([{ $group: { _id: "$ward", count: { $sum: 1 } } }]),
    Alert.aggregate([{ $group: { _id: "$severity", count: { $sum: 1 } } }]),
  ]);

  const averages = avgVitalsAgg[0] || {
    avgTemperature: 0,
    avgPulse: 0,
    avgSystolicBP: 0,
    avgDiastolicBP: 0,
  };

  apiResponse(res, 200, true, "Dashboard stats fetched successfully", {
    stats: {
      totalPatients,
      activePatients,
      criticalPatients,
      alertsToday,
      averageTemperature: Number(averages.avgTemperature?.toFixed(1) || 0),
      averagePulse: Math.round(averages.avgPulse || 0),
      averageBloodPressure: `${Math.round(averages.avgSystolicBP || 0)}/${Math.round(
        averages.avgDiastolicBP || 0
      )}`,
    },
    widgets: {
      recentPatients,
      recentVitals,
      latestAlerts,
    },
    analytics: {
      wardDistribution,
      alertSeverityDistribution,
    },
  });
});

module.exports = { getDashboardStats };
