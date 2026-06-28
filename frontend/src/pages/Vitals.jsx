import { useEffect, useState } from "react";
import { vitalService } from "../services/vitalService";
import VitalTable from "../components/vitals/VitalTable";

export default function Vitals() {
  const [vitals, setVitals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vitalService
      .getAll()
      .then(setVitals)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-ink dark:text-white">All recorded vitals</h2>
      {loading ? <p className="text-sm text-slate-400">Loading…</p> : <VitalTable vitals={vitals} />}
    </div>
  );
}
