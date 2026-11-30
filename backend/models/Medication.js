const mongoose = require("mongoose");

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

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
    scheduleTimes: [
      {
        type: String,
        validate: {
          validator: (v) => HHMM_REGEX.test(v),
          message: "Each schedule time must be in 24-hour HH:mm format (00:00–23:59)",
        },
      },
    ], // ["08:00", "20:00"]
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    instructions: { type: String, trim: true, maxlength: 500 },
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

module.exports = mongoose.models.Medication || mongoose.model("Medication", medicationSchema);
