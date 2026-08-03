const express = require("express");
const {
  createMedication,
  getMedications,
  getMedicationsByPatient,
  getMedicationById,
  updateMedication,
  deleteMedication,
  logDose,
  getDoses,
  checkMissedDoses,
} = require("../controllers/medicationController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getMedications)
  .post(authorize("nurse", "admin"), createMedication);

router.post("/check-missed", authorize("nurse", "admin"), checkMissedDoses);

router.get("/patient/:patientId", getMedicationsByPatient);

router
  .route("/:id/doses")
  .get(getDoses)
  .post(authorize("nurse", "student_nurse", "admin"), logDose);

router
  .route("/:id")
  .get(getMedicationById)
  .put(authorize("nurse", "admin"), updateMedication)
  .delete(authorize("admin"), deleteMedication);

module.exports = router;
