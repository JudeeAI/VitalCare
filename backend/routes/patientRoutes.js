const express = require("express");
const { body, param } = require("express-validator");
const {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
} = require("../controllers/patientController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const validate = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

const createPatientRules = [
  body("fullName").trim().notEmpty().withMessage("Full name is required"),
  body("age")
    .isInt({ min: 0, max: 130 })
    .withMessage("Age must be a whole number between 0 and 130"),
  body("gender")
    .isIn(["male", "female", "other"])
    .withMessage("Gender must be male, female, or other"),
  body("hospitalNumber").trim().notEmpty().withMessage("Hospital number is required"),
  body("ward").trim().notEmpty().withMessage("Ward is required"),
  body("status")
    .optional()
    .isIn(["active", "discharged", "critical"])
    .withMessage("Invalid patient status"),
];

const updatePatientRules = [
  param("id").isMongoId().withMessage("Invalid patient ID"),
  body("fullName").optional().trim().notEmpty().withMessage("Full name cannot be empty"),
  body("age")
    .optional()
    .isInt({ min: 0, max: 130 })
    .withMessage("Age must be a whole number between 0 and 130"),
  body("gender")
    .optional()
    .isIn(["male", "female", "other"])
    .withMessage("Gender must be male, female, or other"),
  body("hospitalNumber")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Hospital number cannot be empty"),
  body("ward").optional().trim().notEmpty().withMessage("Ward cannot be empty"),
  body("status")
    .optional()
    .isIn(["active", "discharged", "critical"])
    .withMessage("Invalid patient status"),
];

router
  .route("/")
  .get(getPatients)
  .post(authorize("nurse", "admin"), createPatientRules, validate, createPatient);

router
  .route("/:id")
  .get([param("id").isMongoId().withMessage("Invalid patient ID")], validate, getPatientById)
  .put(authorize("nurse", "admin"), updatePatientRules, validate, updatePatient)
  .delete(
    authorize("admin"),
    [param("id").isMongoId().withMessage("Invalid patient ID")],
    validate,
    deletePatient
  );

module.exports = router;
