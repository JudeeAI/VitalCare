const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    vitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Vital" },
    alertType: { type: String, required: true }, // e.g. "Hypertension", "Tachycardia"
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

module.exports = mongoose.model("Alert", alertSchema);
