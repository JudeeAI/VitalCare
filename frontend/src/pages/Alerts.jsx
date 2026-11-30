import { useCallback, useEffect, useState } from "react";
import { alertService } from "../services/alertService";
import { useSocket } from "../context/SocketContext";
import AlertList from "../components/alerts/AlertList";
import { toast } from "react-toastify";

const filters = ["all", "open", "acknowledged", "resolved"];

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const { lastAlert, lastDashboardEvent } = useSocket();

  const load = useCallback(async (status, targetPage = 1, showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const params = { page: targetPage, limit: 25 };
      if (status && status !== "all") params.status = status;
      const data = await alertService.getPage(params);
      setAlerts(data.alerts);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load alerts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter, page, true);
  }, [filter, page, load]);

  useEffect(() => {
    if (lastAlert || lastDashboardEvent) {
      load(filter, page, false);
    }
  }, [lastAlert, lastDashboardEvent, filter, page, load]);

  const handleFilterChange = (next) => {
    setFilter(next);
    setPage(1);
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await alertService.update(id, { status });
      toast.success(`Alert marked ${status}`);
      load(filter, page, false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update alert status");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => handleFilterChange(f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize border transition-colors ${
              filter === f
                ? "bg-ink text-white border-ink dark:bg-trace-spo2 dark:border-trace-spo2"
                : "bg-white dark:bg-ink-soft text-slate-600 dark:text-slate-300 border-slate-200 dark:border-ink-line hover:border-slate-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading alerts…</p>
      ) : (
        <>
          <AlertList alerts={alerts} onUpdateStatus={handleUpdateStatus} />

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-sm border border-slate-200 dark:border-ink-line disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-sm border border-slate-200 dark:border-ink-line disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
