const mongoose = require("mongoose");

const vitalSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    systolicBP: { type: Number, required: true },
    diastolicBP: { type: Number, required: true },
    pulse: { type: Number, required: true },
    temperature: { type: Number, required: true }, // Celsius
    respiratoryRate: { type: Number, required: true },
    oxygenSaturation: { type: Number, required: true }, // SpO2 %
    remarks: { type: String, trim: true },
    ewsScore: { type: Number, default: 0 },
    ewsRisk: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low",
    },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

vitalSchema.index({ patientId: 1, recordedAt: -1 });

module.exports = mongoose.model("Vital", vitalSchema);
