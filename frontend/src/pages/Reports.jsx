import { useEffect, useState } from "react";
import { patientService } from "../services/patientService";
import { reportService } from "../services/reportService";
import { toast } from "react-toastify";

export default function Reports() {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);

  useEffect(() => {
    patientService
      .getAll({ limit: 200 })
      .then((d) => setPatients(d.patients || []))
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load patients for reports");
      })
      .finally(() => setLoading(false));
  }, []);

  const runDownload = async (key, fn) => {
    setBusyKey(key);
    try {
      await fn();
    } catch (err) {
      toast.error(err.response?.data?.message || "Report download failed");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
        <h3 className="text-sm font-semibold text-ink dark:text-white mb-1">
          Individual patient report
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          Full profile, latest vitals, history, and alerts for one patient.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            disabled={loading}
            className="flex-1 px-3 py-2 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
          >
            <option value="">Select a patient…</option>
            {patients.map((p) => (
              <option key={p._id} value={p._id}>
                {p.fullName} — {p.hospitalNumber}
              </option>
            ))}
          </select>
          <DownloadButton
            disabled={!patientId}
            busy={busyKey === "patient-pdf"}
            onClick={() =>
              runDownload("patient-pdf", () => reportService.downloadPatientPDF(patientId))
            }
            label="Download PDF"
          />
        </div>
      </div>

      <ReportRow
        title="Vital signs report"
        description="All vitals history as PDF or CSV, scoped to the selected patient (or all patients if none selected)."
        onPdf={() => runDownload("vitals-pdf", () => reportService.downloadVitalsPDF(patientId))}
        onCsv={() => runDownload("vitals-csv", () => reportService.downloadVitalsCSV(patientId))}
        busyKey={busyKey}
        pdfKey="vitals-pdf"
        csvKey="vitals-csv"
      />

      <ReportRow
        title="Alert report"
        description="Alert history as PDF, scoped to the selected patient (or all patients if none selected)."
        onPdf={() => runDownload("alerts-pdf", () => reportService.downloadAlertsPDF(patientId))}
        busyKey={busyKey}
        pdfKey="alerts-pdf"
      />

      <ReportRow
        title="Patient records"
        description="Export every patient record as CSV."
        onCsv={() => runDownload("patients-csv", () => reportService.downloadPatientsCSV())}
        busyKey={busyKey}
        csvKey="patients-csv"
      />
    </div>
  );
}

function ReportRow({ title, description, onPdf, onCsv, busyKey, pdfKey, csvKey }) {
  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5 flex items-center justify-between gap-4">
      <div>
        <h3 className="text-sm font-semibold text-ink dark:text-white">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
      </div>
      <div className="flex gap-2 shrink-0">
        {onPdf && <DownloadButton onClick={onPdf} busy={busyKey === pdfKey} label="PDF" />}
        {onCsv && (
          <DownloadButton
            onClick={onCsv}
            busy={busyKey === csvKey}
            label="CSV"
            variant="outline"
          />
        )}
      </div>
    </div>
  );
}

function DownloadButton({ onClick, label, disabled = false, busy = false, variant = "solid" }) {
  const isDisabled = disabled || busy;
  const base = "px-3 py-2 text-sm font-medium rounded-sm transition-colors";
  const style =
    variant === "solid"
      ? "bg-ink text-white hover:bg-ink-soft dark:bg-trace-spo2 dark:hover:bg-cyan-600"
      : "border border-slate-200 dark:border-ink-line text-ink dark:text-slate-200 hover:border-slate-300";
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className={`${base} ${style} ${isDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
    >
      {busy ? "Downloading…" : label}
    </button>
  );
}
