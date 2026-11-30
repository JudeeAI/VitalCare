const asyncHandler = require("express-async-handler");
const Alert = require("../models/Alert");
const Patient = require("../models/Patient");
const apiResponse = require("../utils/apiResponse");
const { syncPatientCriticalStatus } = require("../services/patientStatusService");
const { emitNewAlert, emitDashboardUpdate } = require("../services/socketService");

// @desc    Get all alerts (filterable by status/severity/patient)
// @route   GET /api/alerts
// @access  All authenticated roles
const getAlerts = asyncHandler(async (req, res) => {
  const { status, severity, patientId, page = 1, limit = 50 } = req.query;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));

  const query = {};
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (patientId) query.patientId = patientId;

  const [alerts, total] = await Promise.all([
    Alert.find(query)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate("patientId", "fullName hospitalNumber ward"),
    Alert.countDocuments(query),
  ]);

  apiResponse(res, 200, true, "Alerts fetched successfully", {
    alerts,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  });
});

// @desc    Manually create an alert
// @route   POST /api/alerts
// @access  Nurse, Admin
const createAlert = asyncHandler(async (req, res) => {
  const { patientId, alertType, severity, message } = req.body;
  const patient = await Patient.findById(patientId);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  const alert = await Alert.create({
    patientId: patient._id,
    alertType,
    severity,
    message,
  });

  await syncPatientCriticalStatus(patient._id);
  emitNewAlert(alert);
  emitDashboardUpdate({ type: "alert_created", patientId: patient._id });

  apiResponse(res, 201, true, "Alert created successfully", { alert });
});

// @desc    Update alert status (acknowledge / resolve)
// @route   PUT /api/alerts/:id
// @access  Nurse, Admin
const updateAlert = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["open", "acknowledged", "resolved"].includes(status)) {
    res.status(400);
    throw new Error("Invalid alert status. Expected open, acknowledged, or resolved");
  }

  const update = { status };
  if (status === "resolved") {
    update.resolvedAt = new Date();
  } else {
    update.resolvedAt = null;
  }

  const alert = await Alert.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });
  if (!alert) {
    res.status(404);
    throw new Error("Alert not found");
  }

  await syncPatientCriticalStatus(alert.patientId);
  emitDashboardUpdate({ type: "alert_updated", patientId: alert.patientId });

  apiResponse(res, 200, true, "Alert updated successfully", { alert });
});

// @desc    Delete an alert
// @route   DELETE /api/alerts/:id
// @access  Admin only
const deleteAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndDelete(req.params.id);
  if (!alert) {
    res.status(404);
    throw new Error("Alert not found");
  }

  await syncPatientCriticalStatus(alert.patientId);
  emitDashboardUpdate({ type: "alert_deleted", patientId: alert.patientId });

  apiResponse(res, 200, true, "Alert deleted successfully");
});

module.exports = { getAlerts, createAlert, updateAlert, deleteAlert };
