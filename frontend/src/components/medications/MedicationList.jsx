import { formatDateTime } from "../../utils/formatDate";

const statusStyles = {
  pending: "bg-slate-100 text-slate-600 dark:bg-ink dark:text-slate-300",
  given: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  missed: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  refused: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  held: "bg-slate-100 text-slate-500 dark:bg-ink dark:text-slate-400",
};

const medStatusStyles = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  held: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  completed: "bg-slate-100 text-slate-500 dark:bg-ink dark:text-slate-400",
  discontinued: "bg-slate-100 text-slate-500 dark:bg-ink dark:text-slate-400",
};

export default function MedicationList({
  medications,
  doseLogs,
  missedCount = 0,
  canPrescribe,
  canAdminister,
  onLogDose,
  onUpdateStatus,
  loggingId,
}) {
  const now = Date.now();

  const dosesFor = (medId) =>
    doseLogs.filter((d) => {
      const id = d.medicationId?._id || d.medicationId;
      return String(id) === String(medId);
    });

  if (!medications.length) {
    return <p className="text-sm text-slate-400">No medications on this chart yet.</p>;
  }

  return (
    <div className="space-y-4">
      {missedCount > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-sm bg-rose-50 dark:bg-rose-950/35 border border-rose-100 dark:border-rose-800/60 text-sm text-rose-700 dark:text-rose-300">
          <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
          {missedCount} missed dose{missedCount === 1 ? "" : "s"} on record for this patient.
        </div>
      )}

      {medications.map((med) => {
        const doses = dosesFor(med._id);
        const due = doses.filter(
          (d) =>
            (d.status === "pending" &&
              new Date(d.scheduledAt).getTime() <= now + 2 * 60 * 60 * 1000) ||
            d.status === "missed"
        );
        const upcoming = doses.filter((d) => d.status === "pending" && !due.includes(d));
        const recent = doses
          .filter((d) => d.status !== "pending" && d.status !== "missed")
          .slice(-5)
          .reverse();

        return (
          <div
            key={med._id}
            className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-ink-line">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-ink dark:text-white">{med.drugName}</h3>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-sm ${
                      medStatusStyles[med.status] || medStatusStyles.active
                    }`}
                  >
                    {med.status}
                  </span>
                </div>
                <p className="readout text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                  {med.dose} · {med.frequency} · {med.route}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Prescribed by {med.prescribedBy}
                  {med.instructions ? ` · ${med.instructions}` : ""}
                </p>
                {med.scheduleTimes?.length > 0 && (
                  <p className="text-xs font-mono text-slate-400 mt-0.5">
                    Schedule: {med.scheduleTimes.join(", ")}
                  </p>
                )}
              </div>

              {canPrescribe && med.status === "active" && (
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(med._id, "held")}
                    className="text-xs text-slate-500 dark:text-slate-300 hover:text-ink dark:hover:text-white px-2 py-1"
                  >
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(med._id, "discontinued")}
                    className="text-xs text-slate-500 dark:text-slate-300 hover:text-rose-600 px-2 py-1"
                  >
                    Stop
                  </button>
                </div>
              )}
              {canPrescribe && med.status === "held" && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus(med._id, "active")}
                  className="text-xs text-trace-spo2 hover:underline px-2 py-1 shrink-0"
                >
                  Resume
                </button>
              )}
            </div>

            <div className="px-4 py-3 space-y-3">
              {due.length > 0 && (
                <DoseGroup title="Due / overdue" accent="#DC2626">
                  {due.map((d) => (
                    <DoseRow
                      key={d._id}
                      dose={d}
                      canAdminister={canAdminister && med.status === "active"}
                      logging={loggingId === d._id}
                      onLog={(status) => onLogDose(med._id, { doseLogId: d._id, status })}
                    />
                  ))}
                </DoseGroup>
              )}

              {upcoming.length > 0 && (
                <DoseGroup title="Upcoming" accent="#0891B2">
                  {upcoming.map((d) => (
                    <DoseRow
                      key={d._id}
                      dose={d}
                      canAdminister={canAdminister && med.status === "active"}
                      logging={loggingId === d._id}
                      onLog={(status) => onLogDose(med._id, { doseLogId: d._id, status })}
                    />
                  ))}
                </DoseGroup>
              )}

              {recent.length > 0 && (
                <DoseGroup title="Recent" accent="#475569">
                  {recent.map((d) => (
                    <DoseRow key={d._id} dose={d} canAdminister={false} />
                  ))}
                </DoseGroup>
              )}

              {canAdminister &&
                med.status === "active" &&
                (!med.scheduleTimes || med.scheduleTimes.length === 0) && (
                  <button
                    type="button"
                    disabled={loggingId === `prn-${med._id}`}
                    onClick={() => onLogDose(med._id, { status: "given" }, `prn-${med._id}`)}
                    className="text-xs font-medium px-3 py-1.5 rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
                  >
                    {loggingId === `prn-${med._id}` ? "Logging…" : "Log PRN dose now"}
                  </button>
                )}

              {!due.length && !upcoming.length && !recent.length && (
                <p className="text-xs text-slate-400">No dose slots in the current window.</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DoseGroup({ title, accent, children }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1.5">
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
        {title}
      </p>
      <ul className="divide-y divide-slate-100 dark:divide-ink-line border border-slate-100 dark:border-ink-line rounded-sm">
        {children}
      </ul>
    </div>
  );
}

function DoseRow({ dose, canAdminister, onLog, logging }) {
  const actionable = dose.status === "pending" || dose.status === "missed";
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2 flex-wrap">
      <div>
        <p className="text-sm text-ink dark:text-white">
          {formatDateTime(dose.scheduledAt)}
          {dose.givenAt && dose.status === "given" && (
            <span className="text-xs text-slate-400 ml-2">
              given {formatDateTime(dose.givenAt)}
            </span>
          )}
        </p>
        {dose.recordedBy?.name && (
          <p className="text-xs text-slate-400">by {dose.recordedBy.name}</p>
        )}
        {dose.notes && <p className="text-xs text-slate-500 dark:text-slate-300">{dose.notes}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`text-[11px] font-medium px-2 py-0.5 rounded-sm capitalize ${
            statusStyles[dose.status] || statusStyles.pending
          }`}
        >
          {dose.status}
        </span>
        {canAdminister && actionable && (
          <>
            <button
              type="button"
              disabled={logging}
              onClick={() => onLog("given")}
              className="text-xs font-medium px-2.5 py-1 rounded-sm bg-trace-pulse text-white hover:bg-green-700 disabled:opacity-50"
            >
              {logging ? "…" : dose.status === "missed" ? "Give late" : "Given"}
            </button>
            <button
              type="button"
              disabled={logging}
              onClick={() => onLog("refused")}
              className="text-xs font-medium px-2.5 py-1 rounded-sm border border-slate-200 dark:border-ink-line text-slate-600 dark:text-slate-300 hover:border-slate-300 disabled:opacity-50"
            >
              Refused
            </button>
          </>
        )}
      </div>
    </li>
  );
}
