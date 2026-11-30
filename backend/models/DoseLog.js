const mongoose = require("mongoose");

/**
 * DoseLog — one scheduled or ad-hoc administration event for a medication.
 * Pending slots past the grace window are flipped to "missed" by missedDoseService.
 */
const doseLogSchema = new mongoose.Schema(
  {
    medicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medication",
      required: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    scheduledAt: { type: Date, required: true },
    givenAt: { type: Date },
    status: {
      type: String,
      enum: ["pending", "given", "missed", "refused", "held"],
      default: "pending",
    },
    notes: { type: String, trim: true },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    alertId: { type: mongoose.Schema.Types.ObjectId, ref: "Alert" },
  },
  { timestamps: true }
);

doseLogSchema.index({ medicationId: 1, scheduledAt: 1 }, { unique: true });
doseLogSchema.index({ patientId: 1, scheduledAt: -1 });
doseLogSchema.index({ status: 1, scheduledAt: 1 });

module.exports = mongoose.models.DoseLog || mongoose.model("DoseLog", doseLogSchema);
