const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/**
 * Reports are downloaded via direct browser navigation rather than fetch,
 * so the httpOnly auth cookie set at login is sent automatically.
 */
export const reportService = {
  patientPDFUrl: (patientId) => `${API_BASE}/reports/patient/${patientId}/pdf`,
  vitalsPDFUrl: (patientId) =>
    `${API_BASE}/reports/vitals/pdf${patientId ? `?patientId=${patientId}` : ""}`,
  alertsPDFUrl: (patientId) =>
    `${API_BASE}/reports/alerts/pdf${patientId ? `?patientId=${patientId}` : ""}`,
  patientsCSVUrl: () => `${API_BASE}/reports/patients/csv`,
  vitalsCSVUrl: (patientId) =>
    `${API_BASE}/reports/vitals/csv${patientId ? `?patientId=${patientId}` : ""}`,
};
