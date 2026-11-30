const asyncHandler = require("express-async-handler");
const Patient = require("../models/Patient");
const Vital = require("../models/Vital");
const Alert = require("../models/Alert");
const Medication = require("../models/Medication");
const DoseLog = require("../models/DoseLog");
const apiResponse = require("../utils/apiResponse");
const { emitDashboardUpdate } = require("../services/socketService");

const ALLOWED_PATIENT_FIELDS = [
  "fullName",
  "age",
  "gender",
  "hospitalNumber",
  "ward",
  "bedNumber",
  "diagnosis",
  "phoneNumber",
  "emergencyContact",
  "dateAdmitted",
  "status",
];

function pickAllowedPatientFields(body) {
  const picked = {};
  for (const key of ALLOWED_PATIENT_FIELDS) {
    if (body[key] !== undefined) picked[key] = body[key];
  }
  return picked;
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// @desc    Create a new patient
// @route   POST /api/patients
// @access  Nurse, Admin
const createPatient = asyncHandler(async (req, res) => {
  const payload = pickAllowedPatientFields(req.body);
  const patient = await Patient.create({ ...payload, createdBy: req.user._id });
  emitDashboardUpdate({ type: "patient_created", patientId: patient._id });
  apiResponse(res, 201, true, "Patient created successfully", { patient });
});

// @desc    Get all patients (search, filter, paginate)
// @route   GET /api/patients?search=&ward=&status=&page=&limit=
// @access  All authenticated roles
const getPatients = asyncHandler(async (req, res) => {
  const { search, ward, status, page = 1, limit = 20 } = req.query;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 20));

  const query = {};
  if (search && String(search).trim()) {
    const pattern = new RegExp(escapeRegex(String(search).trim()), "i");
    query.$or = [{ fullName: pattern }, { hospitalNumber: pattern }, { ward: pattern }];
  }
  if (ward) query.ward = ward;
  if (status) query.status = status;

  const [patients, total] = await Promise.all([
    Patient.find(query)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    Patient.countDocuments(query),
  ]);

  apiResponse(res, 200, true, "Patients fetched successfully", {
    patients,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  });
});

// @desc    Get single patient by id
// @route   GET /api/patients/:id
// @access  All authenticated roles
const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }
  apiResponse(res, 200, true, "Patient fetched successfully", { patient });
});

// @desc    Update a patient
// @route   PUT /api/patients/:id
// @access  Nurse, Admin
const updatePatient = asyncHandler(async (req, res) => {
  const updates = pickAllowedPatientFields(req.body);
  const patient = await Patient.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  // If patient is discharged, discontinue active medications & hold pending future doses
  if (updates.status === "discharged") {
    await Promise.all([
      Medication.updateMany(
        { patientId: patient._id, status: "active" },
        { $set: { status: "completed" } }
      ),
      DoseLog.updateMany(
        { patientId: patient._id, status: "pending" },
        { $set: { status: "held" } }
      ),
    ]);
  }

  emitDashboardUpdate({ type: "patient_updated", patientId: patient._id });
  apiResponse(res, 200, true, "Patient updated successfully", { patient });
});

// @desc    Delete a patient (cascades to vitals, alerts, medications, dose logs)
// @route   DELETE /api/patients/:id
// @access  Admin only
const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndDelete(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  await Promise.all([
    Vital.deleteMany({ patientId: patient._id }),
    Alert.deleteMany({ patientId: patient._id }),
    Medication.deleteMany({ patientId: patient._id }),
    DoseLog.deleteMany({ patientId: patient._id }),
  ]);

  emitDashboardUpdate({ type: "patient_deleted", patientId: patient._id });
  apiResponse(res, 200, true, "Patient and associated clinical records deleted successfully");
});

module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
};
