const mongoose = require("mongoose");

const vitalSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    systolicBP: { type: Number, required: true, min: 30, max: 300 },
    diastolicBP: {
      type: Number,
      required: true,
      min: 15,
      max: 200,
      validate: {
        validator(value) {
          const sys = this.get ? this.get("systolicBP") : this.systolicBP;
          return typeof sys !== "number" || value < sys;
        },
        message: "Diastolic blood pressure must be lower than systolic blood pressure",
      },
    },
    pulse: { type: Number, required: true, min: 15, max: 260 },
    temperature: { type: Number, required: true, min: 25, max: 45 }, // Celsius
    respiratoryRate: { type: Number, required: true, min: 2, max: 80 },
    oxygenSaturation: { type: Number, required: true, min: 40, max: 100 }, // SpO2 %
    remarks: { type: String, trim: true, maxlength: 1000 },
    ewsScore: { type: Number, default: 0, min: 0 },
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

module.exports = mongoose.models.Vital || mongoose.model("Vital", vitalSchema);
