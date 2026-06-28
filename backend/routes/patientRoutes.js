const express = require("express");
const {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
} = require("../controllers/patientController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getPatients)
  .post(authorize("nurse", "admin"), createPatient);

router
  .route("/:id")
  .get(getPatientById)
  .put(authorize("nurse", "admin"), updatePatient)
  .delete(authorize("admin"), deletePatient);

module.exports = router;
