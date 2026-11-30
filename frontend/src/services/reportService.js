import api from "./api";

function extractFilename(contentDisposition, fallback) {
  if (!contentDisposition) return fallback;
  const match = contentDisposition.match(/filename="?([^";]+)"?/i);
  return match?.[1] || fallback;
}

async function downloadBinary(path, fallbackFilename) {
  const response = await api.get(path, { responseType: "blob" });
  const filename = extractFilename(response.headers?.["content-disposition"], fallbackFilename);
  const blobUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10_000);
}

/**
 * Authenticated report downloads via Axios (sends Bearer token + credentials
 * reliably across both same-origin dev proxies and cross-origin deployments).
 */
export const reportService = {
  downloadPatientPDF: (patientId) =>
    downloadBinary(`/reports/patient/${patientId}/pdf`, `patient-${patientId}-report.pdf`),
  downloadVitalsPDF: (patientId) =>
    downloadBinary(
      `/reports/vitals/pdf${patientId ? `?patientId=${encodeURIComponent(patientId)}` : ""}`,
      "vitals-report.pdf"
    ),
  downloadAlertsPDF: (patientId) =>
    downloadBinary(
      `/reports/alerts/pdf${patientId ? `?patientId=${encodeURIComponent(patientId)}` : ""}`,
      "alert-report.pdf"
    ),
  downloadPatientsCSV: () => downloadBinary("/reports/patients/csv", "patients.csv"),
  downloadVitalsCSV: (patientId) =>
    downloadBinary(
      `/reports/vitals/csv${patientId ? `?patientId=${encodeURIComponent(patientId)}` : ""}`,
      "vitals.csv"
    ),
};
