const asyncHandler = require("express-async-handler");
const Medication = require("../models/Medication");
const DoseLog = require("../models/DoseLog");
const Patient = require("../models/Patient");
const apiResponse = require("../utils/apiResponse");
const {
  resolveScheduleTimes,
  ensurePendingDoses,
  runMissedDoseCheck,
  GRACE_MINUTES,
} = require("../services/missedDoseService");
const { emitDashboardUpdate } = require("../services/socketService");

// @desc    Prescribe / add a medication for a patient
// @route   POST /api/medications
// @access  Nurse, Admin
const createMedication = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  const scheduleTimes = resolveScheduleTimes(req.body.frequency, req.body.scheduleTimes);

  const medication = await Medication.create({
    patientId: req.body.patientId,
    drugName: req.body.drugName,
    dose: req.body.dose,
    frequency: req.body.frequency,
    route: req.body.route || "oral",
    prescribedBy: req.body.prescribedBy,
    scheduleTimes,
    startDate: req.body.startDate || new Date(),
    endDate: req.body.endDate,
    instructions: req.body.instructions,
    status: req.body.status || "active",
    createdBy: req.user._id,
  });

  await ensurePendingDoses(medication);
  emitDashboardUpdate({ type: "medication_added", patientId: patient._id });

  apiResponse(res, 201, true, "Medication added", { medication });
});

// @desc    List medications (optionally by patient / status)
// @route   GET /api/medications?patientId=&status=
// @access  All authenticated roles
const getMedications = asyncHandler(async (req, res) => {
  const { patientId, status, page = 1, limit = 50 } = req.query;
  const query = {};
  if (patientId) query.patientId = patientId;
  if (status) query.status = status;

  const medications = await Medication.find(query)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .populate("createdBy", "name role");

  apiResponse(res, 200, true, "Medications fetched", { medications });
});

// @desc    Patient medication chart with recent / due doses
// @route   GET /api/medications/patient/:patientId
// @access  All authenticated roles
const getMedicationsByPatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const medications = await Medication.find({ patientId })
    .sort({ status: 1, drugName: 1 })
    .populate("createdBy", "name role");

  // Ensure today's slots exist before returning due list
  for (const med of medications.filter((m) => m.status === "active")) {
    await ensurePendingDoses(med);
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const doseLogs = await DoseLog.find({
    patientId,
    scheduledAt: { $gte: windowStart, $lte: windowEnd },
  })
    .sort({ scheduledAt: 1 })
    .populate("recordedBy", "name role")
    .populate("medicationId", "drugName dose route frequency");

  const missedCount = await DoseLog.countDocuments({
    patientId,
    status: "missed",
  });

  apiResponse(res, 200, true, "Patient medications fetched", {
    medications,
    doseLogs,
    missedCount,
    graceMinutes: GRACE_MINUTES,
  });
});

// @desc    Get one medication + its dose history
// @route   GET /api/medications/:id
// @access  All authenticated roles
const getMedicationById = asyncHandler(async (req, res) => {
  const medication = await Medication.findById(req.params.id).populate("createdBy", "name role");
  if (!medication) {
    res.status(404);
    throw new Error("Medication not found");
  }

  const doses = await DoseLog.find({ medicationId: medication._id })
    .sort({ scheduledAt: -1 })
    .limit(100)
    .populate("recordedBy", "name role");

  apiResponse(res, 200, true, "Medication fetched", { medication, doses });
});

// @desc    Update a medication (status, dose, schedule, etc.)
// @route   PUT /api/medications/:id
// @access  Nurse, Admin
const updateMedication = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  delete updates.patientId;
  delete updates.createdBy;

  if (updates.frequency || updates.scheduleTimes) {
    const existing = await Medication.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Medication not found");
    }
    updates.scheduleTimes = resolveScheduleTimes(
      updates.frequency || existing.frequency,
      updates.scheduleTimes || existing.scheduleTimes
    );
  }

  const medication = await Medication.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!medication) {
    res.status(404);
    throw new Error("Medication not found");
  }

  if (medication.status === "active") {
    await ensurePendingDoses(medication);
  }

  apiResponse(res, 200, true, "Medication updated", { medication });
});

// @desc    Delete a medication (and its dose logs)
// @route   DELETE /api/medications/:id
// @access  Admin only
const deleteMedication = asyncHandler(async (req, res) => {
  const medication = await Medication.findByIdAndDelete(req.params.id);
  if (!medication) {
    res.status(404);
    throw new Error("Medication not found");
  }
  await DoseLog.deleteMany({ medicationId: medication._id });
  apiResponse(res, 200, true, "Medication deleted");
});

// @desc    Log a dose as given / refused / held (or create an ad-hoc given dose)
// @route   POST /api/medications/:id/doses
// @access  Nurse, Student Nurse, Admin
const logDose = asyncHandler(async (req, res) => {
  const medication = await Medication.findById(req.params.id);
  if (!medication) {
    res.status(404);
    throw new Error("Medication not found");
  }

  const status = req.body.status || "given";
  if (!["given", "refused", "held", "missed"].includes(status)) {
    res.status(400);
    throw new Error("Invalid dose status");
  }

  let dose;

  if (req.body.doseLogId) {
    dose = await DoseLog.findOne({ _id: req.body.doseLogId, medicationId: medication._id });
    if (!dose) {
      res.status(404);
      throw new Error("Dose log not found");
    }
  } else if (req.body.scheduledAt) {
    dose = await DoseLog.findOne({
      medicationId: medication._id,
      scheduledAt: new Date(req.body.scheduledAt),
    });
  }

  if (!dose) {
    // Ad-hoc administration (common for PRN)
    dose = await DoseLog.create({
      medicationId: medication._id,
      patientId: medication.patientId,
      scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : new Date(),
      status: "pending",
    });
  }

  dose.status = status;
  dose.givenAt = status === "given" ? new Date(req.body.givenAt || Date.now()) : dose.givenAt;
  dose.notes = req.body.notes ?? dose.notes;
  dose.recordedBy = req.user._id;
  await dose.save();

  await dose.populate("recordedBy", "name role");
  emitDashboardUpdate({ type: "dose_logged", patientId: medication.patientId });

  apiResponse(res, 200, true, `Dose marked as ${status}`, { dose });
});

// @desc    List dose logs for a medication
// @route   GET /api/medications/:id/doses
// @access  All authenticated roles
const getDoses = asyncHandler(async (req, res) => {
  const doses = await DoseLog.find({ medicationId: req.params.id })
    .sort({ scheduledAt: -1 })
    .limit(Number(req.query.limit) || 50)
    .populate("recordedBy", "name role");

  apiResponse(res, 200, true, "Dose logs fetched", { doses });
});

// @desc    Run missed-dose detection now
// @route   POST /api/medications/check-missed
// @access  Nurse, Admin
const checkMissedDoses = asyncHandler(async (req, res) => {
  const result = await runMissedDoseCheck();
  apiResponse(res, 200, true, "Missed-dose check complete", result);
});

module.exports = {
  createMedication,
  getMedications,
  getMedicationsByPatient,
  getMedicationById,
  updateMedication,
  deleteMedication,
  logDose,
  getDoses,
  checkMissedDoses,
};
