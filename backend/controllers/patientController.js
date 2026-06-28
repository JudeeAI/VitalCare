const asyncHandler = require("express-async-handler");
const Patient = require("../models/Patient");
const apiResponse = require("../utils/apiResponse");

// @desc    Create a new patient
// @route   POST /api/patients
// @access  Nurse, Admin
const createPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.create({ ...req.body, createdBy: req.user._id });
  apiResponse(res, 201, true, "Patient created successfully", { patient });
});

// @desc    Get all patients (search, filter, paginate)
// @route   GET /api/patients?search=&ward=&status=&page=&limit=
// @access  All authenticated roles
const getPatients = asyncHandler(async (req, res) => {
  const { search, ward, status, page = 1, limit = 20 } = req.query;

  const query = {};
  if (search) query.$text = { $search: search };
  if (ward) query.ward = ward;
  if (status) query.status = status;

  const patients = await Patient.find(query)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  const total = await Patient.countDocuments(query);

  apiResponse(res, 200, true, "Patients fetched successfully", {
    patients,
    pagination: { total, page: Number(page), limit: Number(limit) },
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
  const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }
  apiResponse(res, 200, true, "Patient updated successfully", { patient });
});

// @desc    Delete a patient
// @route   DELETE /api/patients/:id
// @access  Admin only
const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndDelete(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }
  apiResponse(res, 200, true, "Patient deleted successfully");
});

module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
};
