const express = require("express");
const { body, param } = require("express-validator");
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
const validate = require("../middleware/validateMiddleware");

const router = express.Router();

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

router.use(protect);

router
  .route("/")
  .get(getMedications)
  .post(
    authorize("nurse", "admin"),
    [
      body("patientId").isMongoId().withMessage("Valid patientId is required"),
      body("drugName").trim().notEmpty().withMessage("Drug name is required"),
      body("dose").trim().notEmpty().withMessage("Dose is required"),
      body("frequency").trim().notEmpty().withMessage("Frequency is required"),
      body("route")
        .optional()
        .isIn(["oral", "IV", "IM", "SC", "topical", "inhalation", "other"])
        .withMessage("Invalid administration route"),
      body("prescribedBy").trim().notEmpty().withMessage("Prescribing clinician is required"),
      body("scheduleTimes")
        .optional()
        .isArray()
        .withMessage("scheduleTimes must be an array")
        .custom((arr) => arr.every((t) => HHMM_REGEX.test(String(t))))
        .withMessage("Each schedule time must be HH:mm (00:00–23:59)"),
    ],
    validate,
    createMedication
  );

router.post("/check-missed", authorize("nurse", "admin"), checkMissedDoses);

router.get(
  "/patient/:patientId",
  [param("patientId").isMongoId().withMessage("Invalid patient ID")],
  validate,
  getMedicationsByPatient
);

router
  .route("/:id/doses")
  .get([param("id").isMongoId().withMessage("Invalid medication ID")], validate, getDoses)
  .post(
    authorize("nurse", "student_nurse", "admin"),
    [
      param("id").isMongoId().withMessage("Invalid medication ID"),
      body("status")
        .optional()
        .isIn(["given", "refused", "held", "missed"])
        .withMessage("Invalid dose status"),
      body("doseLogId").optional().isMongoId().withMessage("Invalid doseLogId"),
    ],
    validate,
    logDose
  );

router
  .route("/:id")
  .get([param("id").isMongoId().withMessage("Invalid medication ID")], validate, getMedicationById)
  .put(
    authorize("nurse", "admin"),
    [
      param("id").isMongoId().withMessage("Invalid medication ID"),
      body("status")
        .optional()
        .isIn(["active", "held", "completed", "discontinued"])
        .withMessage("Invalid medication status"),
      body("scheduleTimes")
        .optional()
        .isArray()
        .custom((arr) => arr.every((t) => HHMM_REGEX.test(String(t))))
        .withMessage("Each schedule time must be HH:mm (00:00–23:59)"),
    ],
    validate,
    updateMedication
  )
  .delete(
    authorize("admin"),
    [param("id").isMongoId().withMessage("Invalid medication ID")],
    validate,
    deleteMedication
  );

module.exports = router;
