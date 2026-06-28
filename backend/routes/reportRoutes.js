const express = require("express");
const {
  patientReportPDF,
  vitalsReportPDF,
  alertReportPDF,
  patientsCSV,
  vitalsCSV,
} = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/patient/:id/pdf", patientReportPDF);
router.get("/vitals/pdf", vitalsReportPDF);
router.get("/alerts/pdf", alertReportPDF);
router.get("/patients/csv", patientsCSV);
router.get("/vitals/csv", vitalsCSV);

module.exports = router;
