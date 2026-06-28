import { formatDateTime } from "../../utils/formatDate";

export default function VitalTable({ vitals }) {
  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-ink-line">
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
            <tr key={v._id}>
              <td className="px-4 py-2.5 text-slate-500 font-sans text-xs">{formatDateTime(v.recordedAt)}</td>
              <td className="px-4 py-2.5">{v.systolicBP}/{v.diastolicBP}</td>
              <td className="px-4 py-2.5">{v.pulse}</td>
              <td className="px-4 py-2.5">{v.temperature}°</td>
              <td className="px-4 py-2.5">{v.respiratoryRate}</td>
              <td className="px-4 py-2.5">{v.oxygenSaturation}%</td>
              <td className="px-4 py-2.5">
                <span
                  className={
                    v.ewsRisk === "high"
                      ? "text-rose-600"
                      : v.ewsRisk === "medium"
                      ? "text-amber-600"
                      : "text-slate-500"
                  }
                >
                  {v.ewsScore}
                </span>
              </td>
              <td className="px-4 py-2.5 text-slate-500 font-sans text-xs">{v.recordedBy?.name || "—"}</td>
            </tr>
          ))}
          {vitals.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-sm font-sans">
                No vitals recorded yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
