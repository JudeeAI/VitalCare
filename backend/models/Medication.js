const mongoose = require("mongoose");

/**
 * Medication — a prescribed drug linked to a patient.
 * scheduleTimes (HH:mm) drives pending dose slots and missed-dose detection.
 * PRN / as-needed meds use an empty schedule and are never auto-flagged missed.
 */
const medicationSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    drugName: { type: String, required: true, trim: true },
    dose: { type: String, required: true, trim: true }, // e.g. "500 mg"
    frequency: { type: String, required: true, trim: true }, // e.g. "BID", "every 8 hours"
    route: {
      type: String,
      enum: ["oral", "IV", "IM", "SC", "topical", "inhalation", "other"],
      default: "oral",
    },
    prescribedBy: { type: String, required: true, trim: true }, // clinician name
    scheduleTimes: [{ type: String }], // ["08:00", "20:00"]
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    instructions: { type: String, trim: true },
    status: {
      type: String,
      enum: ["active", "held", "completed", "discontinued"],
      default: "active",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

medicationSchema.index({ patientId: 1, status: 1 });
medicationSchema.index({ patientId: 1, createdAt: -1 });

module.exports = mongoose.model("Medication", medicationSchema);
