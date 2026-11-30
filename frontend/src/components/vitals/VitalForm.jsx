import { useState } from "react";
import { toast } from "react-toastify";

const empty = {
  systolicBP: "",
  diastolicBP: "",
  pulse: "",
  temperature: "",
  respiratoryRate: "",
  oxygenSaturation: "",
  remarks: "",
};

export default function VitalForm({ patientId, onRecorded }) {
  const [form, setForm] = useState(empty);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sys = Number(form.systolicBP);
    const dia = Number(form.diastolicBP);
    if (dia >= sys) {
      toast.error("Diastolic blood pressure must be lower than systolic blood pressure.");
      return;
    }

    setSubmitting(true);
    setResult(null);
    try {
      const payload = {
        patientId,
        systolicBP: sys,
        diastolicBP: dia,
        pulse: Number(form.pulse),
        temperature: Number(form.temperature),
        respiratoryRate: Number(form.respiratoryRate),
        oxygenSaturation: Number(form.oxygenSaturation),
        remarks: form.remarks,
      };
      const data = await onRecorded(payload);
      setResult(data);
      setForm(empty);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record vitals");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <NumField
          label="Systolic BP"
          unit="mmHg"
          min={30}
          max={300}
          value={form.systolicBP}
          onChange={update("systolicBP")}
          color="#E11D48"
        />
        <NumField
          label="Diastolic BP"
          unit="mmHg"
          min={15}
          max={200}
          value={form.diastolicBP}
          onChange={update("diastolicBP")}
          color="#E11D48"
        />
        <NumField
          label="Pulse"
          unit="bpm"
          min={15}
          max={260}
          value={form.pulse}
          onChange={update("pulse")}
          color="#16A34A"
        />
        <NumField
          label="Temperature"
          unit="°C"
          step="0.1"
          min={25}
          max={45}
          value={form.temperature}
          onChange={update("temperature")}
          color="#7C3AED"
        />
        <NumField
          label="Respiratory rate"
          unit="/min"
          min={2}
          max={80}
          value={form.respiratoryRate}
          onChange={update("respiratoryRate")}
          color="#D97706"
        />
        <NumField
          label="SpO2"
          unit="%"
          min={40}
          max={100}
          value={form.oxygenSaturation}
          onChange={update("oxygenSaturation")}
          color="#0891B2"
        />

        <label className="col-span-2 md:col-span-3 block">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Clinical remarks
          </span>
          <textarea
            value={form.remarks}
            onChange={update("remarks")}
            maxLength={1000}
            rows={2}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-sm focus:border-trace-spo2 dark:bg-ink dark:border-ink-line dark:text-white"
          />
        </label>

        <div className="col-span-2 md:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
          >
            {submitting ? "Recording…" : "Record vitals"}
          </button>
        </div>
      </form>

      {result && (
        <div className="mt-5 border-t border-slate-100 dark:border-ink-line pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Early Warning Score
            </span>
            <span className="readout text-lg font-semibold text-ink dark:text-white">
              {result.ews.score}
            </span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-sm ${
                result.ews.risk === "high"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                  : result.ews.risk === "medium"
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              }`}
            >
              {result.ews.risk} risk
            </span>
          </div>

          {result.alerts.length > 0 && (
            <div className="space-y-1.5">
              {result.alerts.map((a) => (
                <p
                  key={a._id}
                  className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/35 px-3 py-2 rounded-sm"
                >
                  <strong>{a.alertType}:</strong> {a.message}
                </p>
              ))}
            </div>
          )}

          <p className="text-sm text-slate-600 bg-slate-50 dark:bg-ink dark:text-slate-300 px-3 py-2 rounded-sm">
            {result.clinicalInsight}
          </p>
        </div>
      )}
    </div>
  );
}

function NumField({ label, unit, color, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label} {unit && <span className="text-slate-400">({unit})</span>}
      </span>
      <input
        type="number"
        required
        {...props}
        className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-sm focus:border-trace-spo2 dark:bg-ink dark:border-ink-line dark:text-white"
      />
    </label>
  );
}
