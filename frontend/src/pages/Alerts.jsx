import { useEffect, useState } from "react";
import { alertService } from "../services/alertService";
import AlertList from "../components/alerts/AlertList";

const filters = ["all", "open", "acknowledged", "resolved"];

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = async (status) => {
    setLoading(true);
    try {
      const params = status && status !== "all" ? { status } : {};
      setAlerts(await alertService.getAll(params));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize border ${
              filter === f
                ? "bg-ink text-white border-ink"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading alerts…</p>
      ) : (
        <AlertList
          alerts={alerts}
          onUpdateStatus={async (id, status) => {
            await alertService.update(id, { status });
            load(filter);
          }}
        />
      )}
    </div>
  );
}
