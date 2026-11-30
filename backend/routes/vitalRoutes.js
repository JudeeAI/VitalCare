const express = require("express");
const { body, param } = require("express-validator");
const {
  createVital,
  getVitals,
  getVitalsByPatient,
  updateVital,
  deleteVital,
} = require("../controllers/vitalController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const validate = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

const vitalNumberRules = (isOptional = false) => {
  const wrap = (chain) => (isOptional ? chain.optional() : chain);
  return [
    wrap(body("systolicBP"))
      .isFloat({ min: 30, max: 300 })
      .withMessage("Systolic BP must be between 30 and 300 mmHg"),
    wrap(body("diastolicBP"))
      .isFloat({ min: 15, max: 200 })
      .withMessage("Diastolic BP must be between 15 and 200 mmHg")
      .custom((dia, { req }) => {
        if (req.body.systolicBP !== undefined && Number(dia) >= Number(req.body.systolicBP)) {
          throw new Error("Diastolic BP must be lower than systolic BP");
        }
        return true;
      }),
    wrap(body("pulse"))
      .isFloat({ min: 15, max: 260 })
      .withMessage("Pulse must be between 15 and 260 bpm"),
    wrap(body("temperature"))
      .isFloat({ min: 25, max: 45 })
      .withMessage("Temperature must be between 25°C and 45°C"),
    wrap(body("respiratoryRate"))
      .isFloat({ min: 2, max: 80 })
      .withMessage("Respiratory rate must be between 2 and 80 breaths/min"),
    wrap(body("oxygenSaturation"))
      .isFloat({ min: 40, max: 100 })
      .withMessage("SpO2 must be between 40% and 100%"),
    body("remarks")
      .optional()
      .isString()
      .isLength({ max: 1000 })
      .withMessage("Remarks must be 1000 characters or fewer"),
  ];
};

router
  .route("/")
  .get(getVitals)
  .post(
    authorize("nurse", "student_nurse", "admin"),
    [
      body("patientId").isMongoId().withMessage("Valid patientId is required"),
      ...vitalNumberRules(false),
    ],
    validate,
    createVital
  );

router.get(
  "/:patientId",
  [param("patientId").isMongoId().withMessage("Invalid patient ID")],
  validate,
  getVitalsByPatient
);

router
  .route("/:id")
  .put(
    authorize("nurse", "admin"),
    [param("id").isMongoId().withMessage("Invalid vital ID"), ...vitalNumberRules(true)],
    validate,
    updateVital
  )
  .delete(
    authorize("admin"),
    [param("id").isMongoId().withMessage("Invalid vital ID")],
    validate,
    deleteVital
  );

module.exports = router;
