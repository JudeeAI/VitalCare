const express = require("express");
const {
  createVital,
  getVitals,
  getVitalsByPatient,
  updateVital,
  deleteVital,
} = require("../controllers/vitalController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getVitals)
  .post(authorize("nurse", "student_nurse", "admin"), createVital);

router.get("/:patientId", getVitalsByPatient);

router
  .route("/:id")
  .put(authorize("nurse", "admin"), updateVital)
  .delete(authorize("admin"), deleteVital);

module.exports = router;
