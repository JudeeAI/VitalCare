const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    vitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Vital" },
    medicationId: { type: mongoose.Schema.Types.ObjectId, ref: "Medication" },
    doseLogId: { type: mongoose.Schema.Types.ObjectId, ref: "DoseLog" },
    alertType: { type: String, required: true }, // e.g. "Hypertension", "Missed Dose"
    severity: {
      type: String,
      enum: ["normal", "warning", "critical"],
      required: true,
    },
    message: { type: String, required: true },
    status: {
      type: String,
      enum: ["open", "acknowledged", "resolved"],
      default: "open",
    },
    createdAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

alertSchema.index({ patientId: 1, createdAt: -1 });
alertSchema.index({ status: 1, severity: 1 });

module.exports = mongoose.models.Alert || mongoose.model("Alert", alertSchema);
