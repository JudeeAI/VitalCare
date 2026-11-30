import { Link } from "react-router-dom";
import { formatDateTime } from "../../utils/formatDate";

export default function VitalTable({ vitals, showPatient = false }) {
  const colCount = showPatient ? 9 : 8;

  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-ink-line">
            {showPatient && <th className="px-4 py-3">Patient</th>}
            <th className="px-4 py-3">Recorded</th>
            <th className="px-4 py-3">BP</th>
            <th className="px-4 py-3">Pulse</th>
            <th className="px-4 py-3">Temp</th>
            <th className="px-4 py-3">RR</th>
            <th className="px-4 py-3">SpO2</th>
            <th className="px-4 py-3">EWS</th>
            <th className="px-4 py-3">By</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-ink-line readout text-[13px]">
          {vitals.map((v) => (
            <tr key={v._id} className="hover:bg-slate-50 dark:hover:bg-ink">
              {showPatient && (
                <td className="px-4 py-2.5 font-sans">
                  {v.patientId?._id ? (
                    <div>
                      <Link
                        to={`/patients/${v.patientId._id}`}
                        className="font-medium text-ink dark:text-white hover:text-trace-spo2"
                      >
                        {v.patientId.fullName}
                      </Link>
                      {v.patientId.ward && (
                        <p className="text-xs text-slate-400">
                          {v.patientId.ward} · {v.patientId.hospitalNumber}
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-400 text-xs">—</span>
                  )}
                </td>
              )}
              <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 font-sans text-xs">
                {formatDateTime(v.recordedAt)}
              </td>
              <td className="px-4 py-2.5">{v.systolicBP}/{v.diastolicBP}</td>
              <td className="px-4 py-2.5">{v.pulse}</td>
              <td className="px-4 py-2.5">{v.temperature}°</td>
              <td className="px-4 py-2.5">{v.respiratoryRate}</td>
              <td className="px-4 py-2.5">{v.oxygenSaturation}%</td>
              <td className="px-4 py-2.5">
                <span
                  className={
                    v.ewsRisk === "high"
                      ? "text-rose-600 dark:text-rose-400 font-semibold"
                      : v.ewsRisk === "medium"
                      ? "text-amber-600 dark:text-amber-400 font-semibold"
                      : "text-slate-500 dark:text-slate-400"
                  }
                >
                  {v.ewsScore}
                </span>
              </td>
              <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 font-sans text-xs">
                {v.recordedBy?.name || "—"}
              </td>
            </tr>
          ))}
          {vitals.length === 0 && (
            <tr>
              <td
                colSpan={colCount}
                className="px-4 py-8 text-center text-slate-400 text-sm font-sans"
              >
                No vitals recorded yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
