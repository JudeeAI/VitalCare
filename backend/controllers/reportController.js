const asyncHandler = require("express-async-handler");
const Patient = require("../models/Patient");
const Vital = require("../models/Vital");
const Alert = require("../models/Alert");
const {
  sanitizeFilename,
  buildPatientReportPDF,
  buildVitalsReportPDF,
  buildAlertReportPDF,
  patientsToCSV,
  vitalsToCSV,
} = require("../services/reportService");

// @desc    Individual patient report (profile + vitals + alerts) as PDF
// @route   GET /api/reports/patient/:id/pdf
const patientReportPDF = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  const [latestVitalsDesc, totalVitals, latestAlertsDesc, totalAlerts] = await Promise.all([
    Vital.find({ patientId: patient._id }).sort({ recordedAt: -1 }).limit(15),
    Vital.countDocuments({ patientId: patient._id }),
    Alert.find({ patientId: patient._id }).sort({ createdAt: -1 }).limit(15),
    Alert.countDocuments({ patientId: patient._id }),
  ]);

  const vitals = latestVitalsDesc.reverse();
  const alerts = latestAlertsDesc.reverse();
  const safeHospNo = sanitizeFilename(patient.hospitalNumber, "patient");

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="patient-${safeHospNo}-report.pdf"`);
  buildPatientReportPDF(res, patient, vitals, alerts, { totalVitals, totalAlerts });
});

// @desc    Vital signs report as PDF (optionally scoped to one patient)
// @route   GET /api/reports/vitals/pdf?patientId=
const vitalsReportPDF = asyncHandler(async (req, res) => {
  const { patientId } = req.query;
  const query = patientId ? { patientId } : {};
  const vitals = await Vital.find(query)
    .sort({ recordedAt: -1 })
    .limit(500)
    .populate("patientId", "fullName");

  let scopeLabel = "All patients";
  if (patientId) {
    const patient = await Patient.findById(patientId);
    scopeLabel = patient ? patient.fullName : scopeLabel;
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="vitals-report.pdf"`);
  buildVitalsReportPDF(res, vitals, scopeLabel);
});

// @desc    Alert report as PDF (optionally scoped to one patient)
// @route   GET /api/reports/alerts/pdf?patientId=
const alertReportPDF = asyncHandler(async (req, res) => {
  const { patientId } = req.query;
  const query = patientId ? { patientId } : {};
  const alerts = await Alert.find(query)
    .sort({ createdAt: -1 })
    .limit(500)
    .populate("patientId", "fullName");

  let scopeLabel = "All patients";
  if (patientId) {
    const patient = await Patient.findById(patientId);
    scopeLabel = patient ? patient.fullName : scopeLabel;
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="alert-report.pdf"`);
  buildAlertReportPDF(res, alerts, scopeLabel);
});

// @desc    Export all patient records as CSV
// @route   GET /api/reports/patients/csv
const patientsCSV = asyncHandler(async (req, res) => {
  const patients = await Patient.find().sort({ createdAt: -1 }).limit(5000);
  const csv = patientsToCSV(patients);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="patients.csv"`);
  res.send(csv);
});

// @desc    Export vitals history as CSV (optionally scoped to one patient)
// @route   GET /api/reports/vitals/csv?patientId=
const vitalsCSV = asyncHandler(async (req, res) => {
  const { patientId } = req.query;
  const query = patientId ? { patientId } : {};
  const vitals = await Vital.find(query)
    .sort({ recordedAt: -1 })
    .limit(2000)
    .populate("patientId", "fullName")
    .populate("recordedBy", "name");
  const csv = vitalsToCSV(vitals);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="vitals.csv"`);
  res.send(csv);
});

module.exports = {
  patientReportPDF,
  vitalsReportPDF,
  alertReportPDF,
  patientsCSV,
  vitalsCSV,
};
