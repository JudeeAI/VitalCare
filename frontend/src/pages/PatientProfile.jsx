import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { patientService } from "../services/patientService";
import { vitalService } from "../services/vitalService";
import { alertService } from "../services/alertService";
import { medicationService } from "../services/medicationService";
import { useAuth } from "../context/AuthContext";
import VitalForm from "../components/vitals/VitalForm";
import VitalTrendChart from "../components/vitals/VitalTrendChart";
import VitalTable from "../components/vitals/VitalTable";
import AlertList from "../components/alerts/AlertList";
import MedicationForm from "../components/medications/MedicationForm";
import MedicationList from "../components/medications/MedicationList";
import PatientForm from "../components/patients/PatientForm";
import { formatDate } from "../utils/formatDate";
import { toast } from "react-toastify";

export default function PatientProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [patient, setPatient] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [vitals, setVitals] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [medications, setMedications] = useState([]);
  const [doseLogs, setDoseLogs] = useState([]);
  const [missedCount, setMissedCount] = useState(0);
  const [tab, setTab] = useState("overview");
  const [loggingId, setLoggingId] = useState(null);
  const [showMedForm, setShowMedForm] = useState(false);
  const [editingPatient, setEditingPatient] = useState(false);

  const load = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setLoadError("");
      try {
        const [p, v, a, meds] = await Promise.all([
          patientService.getById(id),
          vitalService.getByPatient(id),
          alertService.getAll({ patientId: id }),
          medicationService.getByPatient(id),
        ]);
        setPatient(p);
        setVitals(v);
        setAlerts(a);
        setMedications(meds.medications || []);
        setDoseLogs(meds.doseLogs || []);
        setMissedCount(meds.missedCount || 0);
      } catch (err) {
        const message = err.response?.data?.message || "Unable to load patient profile";
        setLoadError(message);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const handleRecorded = async (payload) => {
    const data = await vitalService.create(payload);
    toast.success("Vitals recorded");
    await load(false);
    return data;
  };

  const handleUpdatePatient = async (payload) => {
    try {
      await patientService.update(id, payload);
      toast.success("Patient details updated");
      setEditingPatient(false);
      await load(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update patient");
    }
  };

  const handleToggleDischarge = async () => {
    const isDischarged = patient.status === "discharged";
    const nextStatus = isDischarged ? "active" : "discharged";
    if (
      !isDischarged &&
      !window.confirm("Discharge this patient? Active medications and pending doses will be closed.")
    ) {
      return;
    }
    try {
      await patientService.update(id, { status: nextStatus });
      toast.success(isDischarged ? "Patient re-admitted as active" : "Patient discharged");
      await load(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update patient status");
    }
  };

  const handleAddMedication = async (payload) => {
    try {
      await medicationService.create(payload);
      toast.success("Medication added");
      setShowMedForm(false);
      await load(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add medication");
    }
  };

  const handleLogDose = async (medicationId, payload, lockKey) => {
    setLoggingId(lockKey || payload.doseLogId || medicationId);
    try {
      await medicationService.logDose(medicationId, payload);
      toast.success(
        payload.status === "given" ? "Dose recorded as given" : `Dose marked ${payload.status}`
      );
      await load(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not log dose");
    } finally {
      setLoggingId(null);
    }
  };

  const handleMedStatus = async (medicationId, status) => {
    try {
      await medicationService.update(medicationId, { status });
      toast.success(`Medication ${status}`);
      await load(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    }
  };

  const canRecord = ["nurse", "student_nurse", "admin"].includes(user?.role);
  const canPrescribe = ["nurse", "admin"].includes(user?.role);
  const latest = vitals[vitals.length - 1];

  if (loading) return <p className="text-sm text-slate-400">Loading patient…</p>;
  if (loadError || !patient) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-rose-600 dark:text-rose-400">
          {loadError || "Patient not found."}
        </p>
        <Link to="/patients" className="text-sm font-medium text-trace-spo2 hover:underline">
          ← Back to patients
        </Link>
      </div>
    );
  }

  const isDischarged = patient.status === "discharged";
  const tabs = ["overview", "medications", "trends", "history", "alerts"];

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink dark:text-white">{patient.fullName}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {patient.age}y · {patient.gender} · {patient.ward}
              {patient.bedNumber && ` · Bed ${patient.bedNumber}`} · Hosp. No.{" "}
              {patient.hospitalNumber}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Diagnosis: {patient.diagnosis || "—"}
            </p>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            {missedCount > 0 && (
              <span className="px-2.5 py-1 rounded-sm text-xs font-medium bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {missedCount} missed dose{missedCount === 1 ? "" : "s"}
              </span>
            )}
            <span
              className={`px-2.5 py-1 rounded-sm text-xs font-medium ${
                patient.status === "critical"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                  : patient.status === "discharged"
                  ? "bg-slate-100 text-slate-500 dark:bg-ink dark:text-slate-400"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              }`}
            >
              {patient.status}
            </span>
            {canPrescribe && (
              <>
                <button
                  type="button"
                  onClick={() => setEditingPatient((v) => !v)}
                  className="px-2.5 py-1 text-xs font-medium rounded-sm border border-slate-200 dark:border-ink-line text-slate-600 dark:text-slate-300 hover:border-slate-300"
                >
                  {editingPatient ? "Cancel edit" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={handleToggleDischarge}
                  className="px-2.5 py-1 text-xs font-medium rounded-sm border border-slate-200 dark:border-ink-line text-slate-600 dark:text-slate-300 hover:border-slate-300"
                >
                  {isDischarged ? "Re-admit" : "Discharge"}
                </button>
              </>
            )}
          </div>
        </div>

        {editingPatient && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-ink-line">
            <PatientForm
              initialValues={patient}
              submitLabel="Update patient"
              onSubmit={handleUpdatePatient}
              onCancel={() => setEditingPatient(false)}
            />
          </div>
        )}

        {latest && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-ink-line">
            <MiniReadout
              label="BP"
              value={`${latest.systolicBP}/${latest.diastolicBP}`}
              color="#E11D48"
            />
            <MiniReadout label="Pulse" value={latest.pulse} color="#16A34A" />
            <MiniReadout label="Temp" value={`${latest.temperature}°`} color="#7C3AED" />
            <MiniReadout label="RR" value={latest.respiratoryRate} color="#D97706" />
            <MiniReadout label="SpO2" value={`${latest.oxygenSaturation}%`} color="#0891B2" />
          </div>
        )}
      </div>

      <div className="flex gap-1 border-b border-slate-200 dark:border-ink-line overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm font-medium capitalize border-b-2 -mb-px whitespace-nowrap ${
              tab === t
                ? "border-trace-spo2 text-ink dark:text-white"
                : "border-transparent text-slate-400"
            }`}
          >
            {t}
            {t === "medications" && missedCount > 0 && (
              <span className="ml-1.5 text-[10px] font-mono text-rose-600 dark:text-rose-400">
                {missedCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {canRecord && !isDischarged && (
            <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5 md:col-span-2">
              <h3 className="text-sm font-semibold text-ink dark:text-white mb-4">
                Record new vitals
              </h3>
              <VitalForm patientId={id} onRecorded={handleRecorded} />
            </div>
          )}
          <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
            <h3 className="text-sm font-semibold text-ink dark:text-white mb-2">Admission</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Date admitted: {formatDate(patient.dateAdmitted)}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Phone: {patient.phoneNumber || "—"}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Emergency contact: {patient.emergencyContact || "—"}
            </p>
          </div>
          <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
            <h3 className="text-sm font-semibold text-ink dark:text-white mb-2">Medications</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {medications.filter((m) => m.status === "active").length} active on chart
            </p>
            {missedCount > 0 && (
              <p className="text-sm text-rose-600 dark:text-rose-400 mt-1">
                {missedCount} missed dose(s) — review the Medications tab
              </p>
            )}
            <button
              type="button"
              onClick={() => setTab("medications")}
              className="mt-3 text-sm font-medium text-trace-spo2 hover:underline"
            >
              Open medication chart
            </button>
          </div>
        </div>
      )}

      {tab === "medications" && (
        <div className="space-y-4">
          {canPrescribe && !isDischarged && (
            <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-sm font-semibold text-ink dark:text-white">Add medication</h3>
                <button
                  type="button"
                  onClick={() => setShowMedForm((v) => !v)}
                  className="text-xs font-medium text-trace-spo2 hover:underline"
                >
                  {showMedForm ? "Hide form" : "Show form"}
                </button>
              </div>
              {showMedForm && <MedicationForm patientId={id} onSaved={handleAddMedication} />}
            </div>
          )}

          <MedicationList
            medications={medications}
            doseLogs={doseLogs}
            missedCount={missedCount}
            canPrescribe={canPrescribe}
            canAdminister={canRecord && !isDischarged}
            onLogDose={handleLogDose}
            onUpdateStatus={handleMedStatus}
            loggingId={loggingId}
          />
        </div>
      )}

      {tab === "trends" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <VitalTrendChart
            title="Blood pressure"
            unit="mmHg"
            data={vitals}
            lines={[
              { key: "systolicBP", name: "Systolic", color: "#E11D48" },
              { key: "diastolicBP", name: "Diastolic", color: "#FB7185" },
            ]}
          />
          <VitalTrendChart
            title="Pulse"
            unit="bpm"
            data={vitals}
            lines={[{ key: "pulse", name: "Pulse", color: "#16A34A" }]}
          />
          <VitalTrendChart
            title="Temperature"
            unit="°C"
            data={vitals}
            lines={[{ key: "temperature", name: "Temp", color: "#7C3AED" }]}
          />
          <VitalTrendChart
            title="Respiratory rate"
            unit="/min"
            data={vitals}
            lines={[{ key: "respiratoryRate", name: "RR", color: "#D97706" }]}
          />
          <VitalTrendChart
            title="Oxygen saturation"
            unit="%"
            data={vitals}
            lines={[{ key: "oxygenSaturation", name: "SpO2", color: "#0891B2" }]}
          />
        </div>
      )}

      {tab === "history" && <VitalTable vitals={[...vitals].reverse()} />}

      {tab === "alerts" && (
        <AlertList
          alerts={alerts}
          onUpdateStatus={async (alertId, status) => {
            try {
              await alertService.update(alertId, { status });
              toast.success(`Alert marked ${status}`);
              await load(false);
            } catch (err) {
              toast.error(err.response?.data?.message || "Could not update alert");
            }
          }}
        />
      )}
    </div>
  );
}

function MiniReadout({ label, value, color }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </p>
      <p className="readout text-xl font-semibold text-ink dark:text-white">{value}</p>
    </div>
  );
}
