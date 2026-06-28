const express = require("express");
const {
  getAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
} = require("../controllers/alertController");
const { protect } = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(getAlerts)
  .post(authorize("nurse", "admin"), createAlert);

router
  .route("/:id")
  .put(authorize("nurse", "admin"), updateAlert)
  .delete(authorize("admin"), deleteAlert);

module.exports = router;
