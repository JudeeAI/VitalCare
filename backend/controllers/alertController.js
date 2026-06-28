const asyncHandler = require("express-async-handler");
const Alert = require("../models/Alert");
const apiResponse = require("../utils/apiResponse");

// @desc    Get all alerts (filterable by status/severity/patient)
// @route   GET /api/alerts
// @access  All authenticated roles
const getAlerts = asyncHandler(async (req, res) => {
  const { status, severity, patientId, page = 1, limit = 50 } = req.query;
  const query = {};
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (patientId) query.patientId = patientId;

  const alerts = await Alert.find(query)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .populate("patientId", "fullName hospitalNumber ward");

  apiResponse(res, 200, true, "Alerts fetched successfully", { alerts });
});

// @desc    Manually create an alert (rarely used — alerts are usually auto-generated)
// @route   POST /api/alerts
// @access  Nurse, Admin
const createAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.create(req.body);
  apiResponse(res, 201, true, "Alert created successfully", { alert });
});

// @desc    Update alert status (acknowledge / resolve)
// @route   PUT /api/alerts/:id
// @access  Nurse, Admin
const updateAlert = asyncHandler(async (req, res) => {
  const update = { ...req.body };
  if (update.status === "resolved") update.resolvedAt = new Date();

  const alert = await Alert.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });
  if (!alert) {
    res.status(404);
    throw new Error("Alert not found");
  }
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
  apiResponse(res, 200, true, "Alert deleted successfully");
});

module.exports = { getAlerts, createAlert, updateAlert, deleteAlert };
