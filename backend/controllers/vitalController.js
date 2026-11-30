const asyncHandler = require("express-async-handler");
const Vital = require("../models/Vital");
const Patient = require("../models/Patient");
const Alert = require("../models/Alert");
const apiResponse = require("../utils/apiResponse");
const { evaluateVitals } = require("../services/alertEngine");
const { calculateEWS, generateClinicalInsight } = require("../services/ewsService");
const { syncPatientCriticalStatus } = require("../services/patientStatusService");
const { emitNewAlert, emitDashboardUpdate } = require("../services/socketService");
const { sendCriticalAlertEmail } = require("../services/emailService");

const ALLOWED_VITAL_FIELDS = [
  "systolicBP",
  "diastolicBP",
  "pulse",
  "temperature",
  "respiratoryRate",
  "oxygenSaturation",
  "remarks",
  "recordedAt",
];

function pickVitalFields(body) {
  const picked = {};
  for (const key of ALLOWED_VITAL_FIELDS) {
    if (body[key] !== undefined) picked[key] = body[key];
  }
  return picked;
}

async function generateAlertsForVital(patient, vital) {
  const detectedAlerts = evaluateVitals(vital);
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
  if (vital.ewsRisk !== "low" && detectedAlerts.length === 0) {
    const alert = await Alert.create({
      patientId: patient._id,
      vitalId: vital._id,
      alertType: "Deterioration Risk",
      severity: vital.ewsRisk === "high" ? "critical" : "warning",
      message: `Composite Early Warning Score ${vital.ewsScore} indicates ${vital.ewsRisk} risk`,
    });
    createdAlerts.push(alert);
    emitNewAlert(alert);
  }

  return createdAlerts;
}

// @desc    Record a new vital signs entry for a patient
// @route   POST /api/vitals
// @access  Nurse, Student Nurse, Admin
const createVital = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }
  if (patient.status === "discharged") {
    res.status(400);
    throw new Error("Cannot record new vitals for a discharged patient");
  }

  const vitalFields = pickVitalFields(req.body);
  const ews = calculateEWS(vitalFields);

  const vital = await Vital.create({
    ...vitalFields,
    patientId: patient._id,
    recordedBy: req.user._id,
    ewsScore: ews.score,
    ewsRisk: ews.risk,
  });

  const createdAlerts = await generateAlertsForVital(patient, vital);
  await syncPatientCriticalStatus(patient._id);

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

  const clinicalInsight = generateClinicalInsight(vital, ews);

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
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));

  const query = {};
  if (patientId) query.patientId = patientId;

  const [vitals, total] = await Promise.all([
    Vital.find(query)
      .sort({ recordedAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate("patientId", "fullName hospitalNumber ward")
      .populate("recordedBy", "name role"),
    Vital.countDocuments(query),
  ]);

  apiResponse(res, 200, true, "Vitals fetched successfully", {
    vitals,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  });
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

// @desc    Update a vital record (recalculates EWS and reconciles alerts)
// @route   PUT /api/vitals/:id
// @access  Nurse, Admin
const updateVital = asyncHandler(async (req, res) => {
  const vital = await Vital.findById(req.params.id);
  if (!vital) {
    res.status(404);
    throw new Error("Vital record not found");
  }

  const updates = pickVitalFields(req.body);
  Object.assign(vital, updates);

  const ews = calculateEWS(vital);
  vital.ewsScore = ews.score;
  vital.ewsRisk = ews.risk;
  await vital.save();

  // Resolve superseded open/acknowledged alerts from the erroneous reading and re-evaluate
  await Alert.updateMany(
    { vitalId: vital._id, status: { $in: ["open", "acknowledged"] } },
    { $set: { status: "resolved", resolvedAt: new Date() } }
  );

  const patient = await Patient.findById(vital.patientId);
  let createdAlerts = [];
  if (patient) {
    createdAlerts = await generateAlertsForVital(patient, vital);
    await syncPatientCriticalStatus(patient._id);
  }

  emitDashboardUpdate({ type: "vital_updated", patientId: vital.patientId });

  apiResponse(res, 200, true, "Vital record updated", {
    vital,
    alerts: createdAlerts,
    ews,
  });
});

// @desc    Delete a vital record (and linked alerts, reconciling patient status)
// @route   DELETE /api/vitals/:id
// @access  Admin only
const deleteVital = asyncHandler(async (req, res) => {
  const vital = await Vital.findByIdAndDelete(req.params.id);
  if (!vital) {
    res.status(404);
    throw new Error("Vital record not found");
  }

  await Alert.deleteMany({ vitalId: vital._id });
  await syncPatientCriticalStatus(vital.patientId);
  emitDashboardUpdate({ type: "vital_deleted", patientId: vital.patientId });

  apiResponse(res, 200, true, "Vital record deleted");
});

module.exports = {
  createVital,
  getVitals,
  getVitalsByPatient,
  updateVital,
  deleteVital,
};
