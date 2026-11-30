const express = require("express");
const { body, param } = require("express-validator");
const {
  getAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
} = require("../controllers/alertController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const validate = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getAlerts)
  .post(
    authorize("nurse", "admin"),
    [
      body("patientId").isMongoId().withMessage("Valid patientId is required"),
      body("alertType").trim().notEmpty().withMessage("Alert type is required"),
      body("severity")
        .isIn(["normal", "warning", "critical"])
        .withMessage("Severity must be normal, warning, or critical"),
      body("message").trim().notEmpty().withMessage("Alert message is required"),
    ],
    validate,
    createAlert
  );

router
  .route("/:id")
  .put(
    authorize("nurse", "admin"),
    [
      param("id").isMongoId().withMessage("Invalid alert ID"),
      body("status")
        .isIn(["open", "acknowledged", "resolved"])
        .withMessage("Status must be open, acknowledged, or resolved"),
    ],
    validate,
    updateAlert
  )
  .delete(
    authorize("admin"),
    [param("id").isMongoId().withMessage("Invalid alert ID")],
    validate,
    deleteAlert
  );

module.exports = router;
