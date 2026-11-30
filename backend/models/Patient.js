const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 0, max: 130 },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
    hospitalNumber: { type: String, required: true, unique: true, trim: true },
    ward: { type: String, required: true, trim: true },
    bedNumber: { type: String, trim: true },
    diagnosis: { type: String, trim: true },
    phoneNumber: { type: String, trim: true },
    emergencyContact: { type: String, trim: true },
    dateAdmitted: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["active", "discharged", "critical"],
      default: "active",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

patientSchema.index({ fullName: "text", hospitalNumber: "text" });

module.exports = mongoose.models.Patient || mongoose.model("Patient", patientSchema);
