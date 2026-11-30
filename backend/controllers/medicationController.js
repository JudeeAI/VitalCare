const asyncHandler = require("express-async-handler");
const Medication = require("../models/Medication");
const DoseLog = require("../models/DoseLog");
const Patient = require("../models/Patient");
const Alert = require("../models/Alert");
const apiResponse = require("../utils/apiResponse");
const {
  resolveScheduleTimes,
  ensurePendingDoses,
  runMissedDoseCheck,
  GRACE_MINUTES,
} = require("../services/missedDoseService");
const { syncPatientCriticalStatus } = require("../services/patientStatusService");
const { emitDashboardUpdate } = require("../services/socketService");

const ALLOWED_MEDICATION_UPDATE_FIELDS = [
  "drugName",
  "dose",
  "frequency",
  "route",
  "prescribedBy",
  "scheduleTimes",
  "startDate",
  "endDate",
  "instructions",
  "status",
];

// @desc    Prescribe / add a medication for a patient
// @route   POST /api/medications
// @access  Nurse, Admin
const createMedication = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }
  if (patient.status === "discharged") {
    res.status(400);
    throw new Error("Cannot prescribe medications for a discharged patient");
  }

  let scheduleTimes;
  try {
    scheduleTimes = resolveScheduleTimes(req.body.frequency, req.body.scheduleTimes);
  } catch (err) {
    res.status(400);
    throw err;
  }

  const medication = await Medication.create({
    patientId: patient._id,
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
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));

  const query = {};
  if (patientId) query.patientId = patientId;
  if (status) query.status = status;

  const medications = await Medication.find(query)
    .sort({ createdAt: -1 })
    .skip((safePage - 1) * safeLimit)
    .limit(safeLimit)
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
  const updates = {};
  for (const key of ALLOWED_MEDICATION_UPDATE_FIELDS) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (updates.frequency || updates.scheduleTimes) {
    const existing = await Medication.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Medication not found");
    }
    try {
      updates.scheduleTimes = resolveScheduleTimes(
        updates.frequency || existing.frequency,
        updates.scheduleTimes || existing.scheduleTimes
      );
    } catch (err) {
      res.status(400);
      throw err;
    }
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
  } else {
    // Hold future pending slots when medication is held, completed, or discontinued
    await DoseLog.updateMany(
      { medicationId: medication._id, status: "pending" },
      { $set: { status: "held" } }
    );
  }

  emitDashboardUpdate({ type: "medication_updated", patientId: medication.patientId });
  apiResponse(res, 200, true, "Medication updated", { medication });
});

// @desc    Delete a medication (and its dose logs + linked alerts)
// @route   DELETE /api/medications/:id
// @access  Admin only
const deleteMedication = asyncHandler(async (req, res) => {
  const medication = await Medication.findByIdAndDelete(req.params.id);
  if (!medication) {
    res.status(404);
    throw new Error("Medication not found");
  }
  await Promise.all([
    DoseLog.deleteMany({ medicationId: medication._id }),
    Alert.deleteMany({ medicationId: medication._id }),
  ]);
  await syncPatientCriticalStatus(medication.patientId);
  emitDashboardUpdate({ type: "medication_deleted", patientId: medication.patientId });

  apiResponse(res, 200, true, "Medication deleted");
});

// @desc    Log a dose as given / refused / held (including late administration of a missed dose)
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

  // If this dose previously triggered an open/acknowledged Missed Dose alert and has now been
  // addressed (given / refused / held), resolve the linked alert and reconcile patient status.
  if (["given", "refused", "held"].includes(status)) {
    await Alert.updateMany(
      {
        doseLogId: dose._id,
        alertType: "Missed Dose",
        status: { $in: ["open", "acknowledged"] },
      },
      { $set: { status: "resolved", resolvedAt: new Date() } }
    );
    await syncPatientCriticalStatus(medication.patientId);
  }

  await dose.populate("recordedBy", "name role");
  emitDashboardUpdate({ type: "dose_logged", patientId: medication.patientId });

  apiResponse(res, 200, true, `Dose marked as ${status}`, { dose });
});

// @desc    List dose logs for a medication
// @route   GET /api/medications/:id/doses
// @access  All authenticated roles
const getDoses = asyncHandler(async (req, res) => {
  const safeLimit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const doses = await DoseLog.find({ medicationId: req.params.id })
    .sort({ scheduledAt: -1 })
    .limit(safeLimit)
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
