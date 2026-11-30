const Patient = require("../models/Patient");
const Alert = require("../models/Alert");

/**
 * Reconciles a patient's status ("active" vs "critical") based on whether
 * they still have any open or acknowledged critical alerts.
 * Never overrides "discharged".
 */
async function syncPatientCriticalStatus(patientId) {
  if (!patientId) return null;
  const patient = await Patient.findById(patientId);
  if (!patient || patient.status === "discharged") return patient;

  const activeCriticalCount = await Alert.countDocuments({
    patientId: patient._id,
    severity: "critical",
    status: { $in: ["open", "acknowledged"] },
  });

  const nextStatus = activeCriticalCount > 0 ? "critical" : "active";
  if (patient.status !== nextStatus) {
    patient.status = nextStatus;
    await patient.save();
  }
  return patient;
}

module.exports = { syncPatientCriticalStatus };
