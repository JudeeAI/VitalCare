import { useEffect, useState } from "react";
import { patientService } from "../services/patientService";
import { reportService } from "../services/reportService";

export default function Reports() {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    patientService
      .getAll({ limit: 200 })
      .then((d) => setPatients(d.patients))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
        <h3 className="text-sm font-semibold text-ink dark:text-white mb-1">Individual patient report</h3>
        <p className="text-xs text-slate-500 mb-3">Full profile, latest vitals, history, and alerts for one patient.</p>
        <div className="flex gap-3">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            disabled={loading}
            className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-sm bg-white focus:border-trace-spo2"
          >
            <option value="">Select a patient…</option>
            {patients.map((p) => (
              <option key={p._id} value={p._id}>
                {p.fullName} — {p.hospitalNumber}
              </option>
            ))}
          </select>
          <DownloadButton href={patientId && reportService.patientPDFUrl(patientId)} label="Download PDF" />
        </div>
      </div>

      <ReportRow
        title="Vital signs report"
        description="All vitals history as PDF, scoped to the selected patient (or all patients if none selected)."
        pdfHref={reportService.vitalsPDFUrl(patientId)}
        csvHref={reportService.vitalsCSVUrl(patientId)}
      />

      <ReportRow
        title="Alert report"
        description="Alert history as PDF, scoped to the selected patient (or all patients if none selected)."
        pdfHref={reportService.alertsPDFUrl(patientId)}
      />

      <ReportRow
        title="Patient records"
        description="Export every patient record as CSV."
        csvHref={reportService.patientsCSVUrl()}
      />
    </div>
  );
}

function ReportRow({ title, description, pdfHref, csvHref }) {
  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5 flex items-center justify-between gap-4">
      <div>
        <h3 className="text-sm font-semibold text-ink dark:text-white">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{description}</p>
      </div>
      <div className="flex gap-2 shrink-0">
        {pdfHref && <DownloadButton href={pdfHref} label="PDF" />}
        {csvHref && <DownloadButton href={csvHref} label="CSV" variant="outline" />}
      </div>
    </div>
  );
}

function DownloadButton({ href, label, variant = "solid" }) {
  const disabled = !href;
  const base = "px-3 py-2 text-sm font-medium rounded-sm";
  const style =
    variant === "solid"
      ? "bg-ink text-white hover:bg-ink-soft"
      : "border border-slate-200 text-ink hover:border-slate-300";
  return (
    <a
      href={href || "#"}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => disabled && e.preventDefault()}
      className={`${base} ${style} ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
    >
      {label}
    </a>
  );
}
