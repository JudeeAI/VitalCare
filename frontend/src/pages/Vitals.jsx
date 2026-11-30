import { useCallback, useEffect, useState } from "react";
import { vitalService } from "../services/vitalService";
import { useSocket } from "../context/SocketContext";
import VitalTable from "../components/vitals/VitalTable";
import { toast } from "react-toastify";

export default function Vitals() {
  const [vitals, setVitals] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const { lastDashboardEvent } = useSocket();

  const load = useCallback(async (targetPage = 1, showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const data = await vitalService.getAll({ page: targetPage, limit: 25 });
      setVitals(data.vitals || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load vitals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, true);
  }, [page, load]);

  useEffect(() => {
    if (lastDashboardEvent?.type?.startsWith("vital_")) {
      load(page, false);
    }
  }, [lastDashboardEvent, page, load]);

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-ink dark:text-white">All recorded vitals</h2>
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : (
        <>
          <VitalTable vitals={vitals} showPatient />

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
