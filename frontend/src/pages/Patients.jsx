import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { patientService } from "../services/patientService";
import { useAuth } from "../context/AuthContext";
import PatientTable from "../components/patients/PatientTable";
import PatientForm from "../components/patients/PatientForm";
import { toast } from "react-toastify";

const statusFilters = ["all", "active", "critical", "discharged"];

export default function Patients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (querySearch = "", status = "all", targetPage = 1) => {
    setLoading(true);
    try {
      const params = { page: targetPage, limit: 20 };
      if (querySearch.trim()) params.search = querySearch.trim();
      if (status && status !== "all") params.status = status;
      const data = await patientService.getAll(params);
      setPatients(data.patients || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load patients");
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced live search + status/page updates
  useEffect(() => {
    const timer = setTimeout(() => {
      load(search, statusFilter, page);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, statusFilter, page, load]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    load(search, statusFilter, 1);
  };

  const handleCreate = async (payload) => {
    try {
      const patient = await patientService.create(payload);
      toast.success("Patient created");
      setShowForm(false);
      navigate(`/patients/${patient._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create patient");
    }
  };

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Delete this patient record and all associated vitals, alerts, and medications? This cannot be undone."
      )
    ) {
      return;
    }
    try {
      await patientService.remove(id);
      toast.success("Patient deleted");
      load(search, statusFilter, page);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete patient");
    }
  };

  const canCreate = ["nurse", "admin"].includes(user?.role);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 max-w-md gap-2">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, hospital no., or ward…"
            className="flex-1 px-3 py-2 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink-soft dark:text-white focus:border-trace-spo2"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs border border-slate-200 dark:border-ink-line rounded-sm text-slate-500 dark:text-slate-300 hover:text-ink"
            >
              Clear
            </button>
          )}
        </form>
        {canCreate && (
          <button
            onClick={() => setShowForm((s) => !s)}
            className="px-4 py-2 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft dark:bg-trace-spo2 dark:hover:bg-cyan-600 self-start sm:self-auto"
          >
            {showForm ? "Close" : "+ New patient"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {statusFilters.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatusFilter(s);
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize border transition-colors ${
              statusFilter === s
                ? "bg-ink text-white border-ink dark:bg-trace-spo2 dark:border-trace-spo2"
                : "bg-white dark:bg-ink-soft text-slate-600 dark:text-slate-300 border-slate-200 dark:border-ink-line hover:border-slate-300"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
          <PatientForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading patients…</p>
      ) : (
        <>
          <PatientTable
            patients={patients}
            onDelete={handleDelete}
            canDelete={user?.role === "admin"}
          />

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
