const asyncHandler = require("express-async-handler");
const Vital = require("../models/Vital");
const Patient = require("../models/Patient");
const Alert = require("../models/Alert");
const apiResponse = require("../utils/apiResponse");
const { evaluateVitals } = require("../services/alertEngine");
const { calculateEWS, generateClinicalInsight } = require("../services/ewsService");
const { emitNewAlert, emitDashboardUpdate } = require("../services/socketService");
const { sendCriticalAlertEmail } = require("../services/emailService");

// @desc    Record a new vital signs entry for a patient
// @route   POST /api/vitals
// @access  Nurse, Student Nurse, Admin
const createVital = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  const ews = calculateEWS(req.body);

  const vital = await Vital.create({
    ...req.body,
    recordedBy: req.user._id,
    ewsScore: ews.score,
    ewsRisk: ews.risk,
  });

  // Run alert engine against this reading
  const detectedAlerts = evaluateVitals(req.body);
  const createdAlerts = [];

  for (const a of detectedAlerts) {
    const alert = await Alert.create({
      patientId: patient._id,
      vitalId: vital._id,
      alertType: a.alertType,
      severity: a.severity,
      message: a.message,
    });
    createdAlerts.push(alert);
    emitNewAlert(alert);
  }

  // If overall EWS risk is high/medium but no individual threshold alert
  // was raised, still flag a composite "Deterioration Risk" alert.
  if (ews.risk !== "low" && detectedAlerts.length === 0) {
    const alert = await Alert.create({
      patientId: patient._id,
      vitalId: vital._id,
      alertType: "Deterioration Risk",
      severity: ews.risk === "high" ? "critical" : "warning",
      message: `Composite Early Warning Score ${ews.score} indicates ${ews.risk} risk`,
    });
    createdAlerts.push(alert);
    emitNewAlert(alert);
  }

  // Update patient status flag if critical
  if (createdAlerts.some((a) => a.severity === "critical")) {
    patient.status = "critical";
    await patient.save();
  }

  // Notify admins by email for any critical alert (best-effort, never blocks the response)
  createdAlerts
    .filter((a) => a.severity === "critical")
    .forEach((a) =>
      sendCriticalAlertEmail({
        patientName: patient.fullName,
        alertType: a.alertType,
        message: a.message,
      })
    );

  const clinicalInsight = generateClinicalInsight(req.body, ews);

  emitDashboardUpdate({ type: "vital_recorded", patientId: patient._id });

  apiResponse(res, 201, true, "Vital signs recorded", {
    vital,
    alerts: createdAlerts,
    ews,
    clinicalInsight,
  });
});

// @desc    Get all vitals (optionally filtered by patient)
// @route   GET /api/vitals
// @access  All authenticated roles
const getVitals = asyncHandler(async (req, res) => {
  const { patientId, page = 1, limit = 50 } = req.query;
  const query = {};
  if (patientId) query.patientId = patientId;

  const vitals = await Vital.find(query)
    .sort({ recordedAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .populate("recordedBy", "name role");

  apiResponse(res, 200, true, "Vitals fetched successfully", { vitals });
});

// @desc    Get vitals history for a specific patient (for trend charts)
// @route   GET /api/vitals/:patientId
// @access  All authenticated roles
const getVitalsByPatient = asyncHandler(async (req, res) => {
  const vitals = await Vital.find({ patientId: req.params.patientId })
    .sort({ recordedAt: 1 })
    .populate("recordedBy", "name role");

  apiResponse(res, 200, true, "Patient vitals history fetched", { vitals });
});

// @desc    Update a vital record (e.g. correcting a data-entry error)
// @route   PUT /api/vitals/:id
// @access  Nurse, Admin
const updateVital = asyncHandler(async (req, res) => {
  const vital = await Vital.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!vital) {
    res.status(404);
    throw new Error("Vital record not found");
  }
  apiResponse(res, 200, true, "Vital record updated", { vital });
});

// @desc    Delete a vital record
// @route   DELETE /api/vitals/:id
// @access  Admin only
const deleteVital = asyncHandler(async (req, res) => {
  const vital = await Vital.findByIdAndDelete(req.params.id);
  if (!vital) {
    res.status(404);
    throw new Error("Vital record not found");
  }
  apiResponse(res, 200, true, "Vital record deleted");
});

module.exports = {
  createVital,
  getVitals,
  getVitalsByPatient,
  updateVital,
  deleteVital,
};
