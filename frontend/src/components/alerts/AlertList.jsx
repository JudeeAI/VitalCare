import { Link } from "react-router-dom";
import { timeAgo } from "../../utils/formatDate";
import { severityStyles, severityLabel } from "../../utils/severityColors";

export default function AlertList({ alerts, onUpdateStatus }) {
  return (
    <div className="space-y-2">
      {alerts.map((a) => {
        const s = severityStyles[a.severity] || severityStyles.normal;
        return (
          <div
            key={a._id}
            className={`flex items-start justify-between gap-3 px-4 py-3 rounded-sm border ${s.bg} ${s.border}`}
          >
            <div className="flex items-start gap-3">
              <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
              <div>
                <p className="text-sm font-medium text-ink dark:text-white">
                  {a.alertType}
                  <span className={`ml-2 text-xs font-medium ${s.text}`}>
                    {severityLabel(a.severity)}
                  </span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{a.message}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {a.patientId?._id ? (
                    <Link to={`/patients/${a.patientId._id}`} className="hover:text-trace-spo2 underline">
                      {a.patientId.fullName}
                    </Link>
                  ) : (
                    a.patientId?.fullName || "Patient"
                  )}{" "}
                  · {timeAgo(a.createdAt)} · {a.status}
                </p>
              </div>
            </div>
            {onUpdateStatus && a.status !== "resolved" && (
              <div className="flex gap-2 shrink-0">
                {a.status === "open" && (
                  <button
                    onClick={() => onUpdateStatus(a._id, "acknowledged")}
                    className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-ink dark:hover:text-white"
                  >
                    Acknowledge
                  </button>
                )}
                <button
                  onClick={() => onUpdateStatus(a._id, "resolved")}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400"
                >
                  Resolve
                </button>
              </div>
            )}
          </div>
        );
      })}
      {alerts.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-8">No alerts to show.</p>
      )}
    </div>
  );
}
