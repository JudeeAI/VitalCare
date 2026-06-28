import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { patientService } from "../services/patientService";
import { useAuth } from "../context/AuthContext";
import PatientTable from "../components/patients/PatientTable";
import PatientForm from "../components/patients/PatientForm";
import { toast } from "react-toastify";

export default function Patients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async (params = {}) => {
    setLoading(true);
    try {
      const data = await patientService.getAll(params);
      setPatients(data.patients);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    load({ search });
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
    if (!window.confirm("Delete this patient record? This cannot be undone.")) return;
    await patientService.remove(id);
    toast.success("Patient deleted");
    load({ search });
  };

  const canCreate = ["nurse", "admin"].includes(user?.role);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or hospital number…"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-sm bg-white focus:border-trace-spo2"
          />
        </form>
        {canCreate && (
          <button
            onClick={() => setShowForm((s) => !s)}
            className="px-4 py-2 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft"
          >
            {showForm ? "Close" : "+ New patient"}
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-5">
          <PatientForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading patients…</p>
      ) : (
        <PatientTable patients={patients} onDelete={handleDelete} canDelete={user?.role === "admin"} />
      )}
    </div>
  );
}
