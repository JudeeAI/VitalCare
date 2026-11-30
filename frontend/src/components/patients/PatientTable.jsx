import { Link } from "react-router-dom";
import { formatDate } from "../../utils/formatDate";

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  critical: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  discharged: "bg-slate-100 text-slate-500 dark:bg-ink dark:text-slate-400",
};

export default function PatientTable({ patients, onDelete, canDelete }) {
  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-ink-line">
            <th className="px-4 py-3">Patient</th>
            <th className="px-4 py-3">Hosp. No.</th>
            <th className="px-4 py-3">Ward / Bed</th>
            <th className="px-4 py-3">Admitted</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-ink-line">
          {patients.map((p) => (
            <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-ink">
              <td className="px-4 py-3">
                <Link
                  to={`/patients/${p._id}`}
                  className="font-medium text-ink dark:text-white hover:text-trace-spo2"
                >
                  {p.fullName}
                </Link>
                <p className="text-xs text-slate-400">
                  {p.age}y · {p.gender}
                </p>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                {p.hospitalNumber}
              </td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                {p.ward} {p.bedNumber && `· Bed ${p.bedNumber}`}
              </td>
              <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                {formatDate(p.dateAdmitted)}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`px-2 py-0.5 rounded-sm text-xs font-medium ${
                    statusStyles[p.status] || statusStyles.active
                  }`}
                >
                  {p.status}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                {canDelete && (
                  <button
                    onClick={() => onDelete(p._id)}
                    className="text-xs text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
          {patients.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-sm">
                No patients match your search.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
