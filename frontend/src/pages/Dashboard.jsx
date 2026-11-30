import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dashboardService } from "../services/dashboardService";
import { useSocket } from "../context/SocketContext";
import StatCard from "../components/dashboard/StatCard";
import RecentList from "../components/dashboard/RecentList";
import { timeAgo } from "../utils/formatDate";
import { severityStyles } from "../utils/severityColors";
import { toast } from "react-toastify";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { lastDashboardEvent, lastAlert } = useSocket();

  const loadStats = useCallback((showSpinner = false) => {
    if (showSpinner) setLoading(true);
    dashboardService
      .getStats()
      .then(setData)
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load dashboard");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStats(true);
  }, [loadStats]);

  // Refresh live ward overview whenever vitals, doses, patients, or alerts change
  useEffect(() => {
    if (lastDashboardEvent || lastAlert) {
      loadStats(false);
    }
  }, [lastDashboardEvent, lastAlert, loadStats]);

  if (loading) return <p className="text-sm text-slate-400">Loading dashboard…</p>;
  if (!data) return <p className="text-sm text-slate-400">Unable to load dashboard.</p>;

  const { stats, widgets, analytics } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total patients" value={stats.totalPatients} color="#0891B2" />
        <StatCard label="Active patients" value={stats.activePatients} color="#16A34A" />
        <StatCard label="Critical patients" value={stats.criticalPatients} color="#DC2626" />
        <StatCard label="Alerts today" value={stats.alertsToday} color="#D97706" />
        <StatCard
          label="Avg. temperature"
          value={stats.averageTemperature}
          unit="°C"
          color="#7C3AED"
        />
        <StatCard label="Avg. pulse" value={stats.averagePulse} unit="bpm" color="#16A34A" />
        <StatCard
          label="Avg. blood pressure"
          value={stats.averageBloodPressure}
          unit="mmHg"
          color="#E11D48"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <RecentList
          title="Recent patients"
          items={widgets.recentPatients}
          renderItem={(p) => (
            <Link to={`/patients/${p._id}`} className="block">
              <p className="text-sm font-medium text-ink dark:text-slate-100 hover:text-trace-spo2">
                {p.fullName}
              </p>
              <p className="text-xs text-slate-400">
                {p.ward} · {timeAgo(p.createdAt)}
              </p>
            </Link>
          )}
        />
        <RecentList
          title="Recent vitals"
          items={widgets.recentVitals}
          renderItem={(v) => (
            <div>
              {v.patientId?._id ? (
                <Link
                  to={`/patients/${v.patientId._id}`}
                  className="text-sm font-medium text-ink dark:text-slate-100 hover:text-trace-spo2"
                >
                  {v.patientId.fullName}
                </Link>
              ) : (
                <p className="text-sm font-medium text-ink dark:text-slate-100">
                  {v.patientId?.fullName || "Unknown patient"}
                </p>
              )}
              <p className="readout text-xs text-slate-500 dark:text-slate-300">
                BP {v.systolicBP}/{v.diastolicBP} · HR {v.pulse} · SpO2 {v.oxygenSaturation}%
              </p>
              <p className="text-xs text-slate-400">{timeAgo(v.recordedAt)}</p>
            </div>
          )}
        />
        <RecentList
          title="Latest alerts"
          items={widgets.latestAlerts}
          renderItem={(a) => {
            const s = severityStyles[a.severity] || severityStyles.normal;
            return (
              <div className="flex items-start gap-2">
                <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
                <div>
                  <p className="text-sm font-medium text-ink dark:text-slate-100">{a.alertType}</p>
                  <p className="text-xs text-slate-400">
                    {a.patientId?.fullName || "Unknown patient"} · {timeAgo(a.createdAt)}
                  </p>
                </div>
              </div>
            );
          }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-4">
          <h3 className="text-sm font-semibold text-ink dark:text-white mb-3">Patients per ward</h3>
          <div className="space-y-2">
            {analytics.wardDistribution.map((w) => (
              <div key={w._id || "unassigned"} className="flex items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400 w-28 truncate">
                  {w._id || "Unassigned"}
                </span>
                <div className="flex-1 h-2 bg-slate-100 dark:bg-ink rounded-full overflow-hidden">
                  <div
                    className="h-full bg-trace-spo2"
                    style={{ width: `${Math.min(100, w.count * 10)}%` }}
                  />
                </div>
                <span className="readout text-xs text-slate-600 dark:text-slate-300 w-6 text-right">
                  {w.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-4">
          <h3 className="text-sm font-semibold text-ink dark:text-white mb-3">
            Alert distribution
          </h3>
          <div className="space-y-2">
            {analytics.alertSeverityDistribution.map((a) => {
              const s = severityStyles[a._id] || severityStyles.normal;
              return (
                <div key={a._id} className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                  <span className="text-xs text-slate-500 dark:text-slate-400 w-24 capitalize">
                    {a._id}
                  </span>
                  <div className="flex-1 h-2 bg-slate-100 dark:bg-ink rounded-full overflow-hidden">
                    <div
                      className={s.dot}
                      style={{ width: `${Math.min(100, a.count * 8)}%`, height: "100%" }}
                    />
                  </div>
                  <span className="readout text-xs text-slate-600 dark:text-slate-300 w-6 text-right">
                    {a.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
