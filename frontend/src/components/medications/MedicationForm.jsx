import { useState } from "react";

const FREQUENCY_OPTIONS = [
  "OD",
  "BID",
  "TID",
  "QID",
  "Q4H",
  "Q6H",
  "Q8H",
  "Q12H",
  "PRN",
];

const ROUTE_OPTIONS = ["oral", "IV", "IM", "SC", "topical", "inhalation", "other"];

const empty = {
  drugName: "",
  dose: "",
  frequency: "BID",
  route: "oral",
  prescribedBy: "",
  instructions: "",
};

export default function MedicationForm({ patientId, onSaved }) {
  const [form, setForm] = useState(empty);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSaved({ ...form, patientId });
      setForm(empty);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="Drug name">
        <input
          required
          value={form.drugName}
          onChange={update("drugName")}
          placeholder="e.g. Amoxicillin"
          className={inputClass}
        />
      </Field>
      <Field label="Dose">
        <input
          required
          value={form.dose}
          onChange={update("dose")}
          placeholder="e.g. 500 mg"
          className={inputClass}
        />
      </Field>
      <Field label="Frequency">
        <select required value={form.frequency} onChange={update("frequency")} className={inputClass}>
          {FREQUENCY_OPTIONS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Route">
        <select required value={form.route} onChange={update("route")} className={inputClass}>
          {ROUTE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Prescribed by">
        <input
          required
          value={form.prescribedBy}
          onChange={update("prescribedBy")}
          placeholder="e.g. Dr. Okonkwo"
          className={inputClass}
        />
      </Field>
      <Field label="Instructions (optional)">
        <input
          value={form.instructions}
          onChange={update("instructions")}
          placeholder="e.g. With food"
          className={inputClass}
        />
      </Field>

      <div className="sm:col-span-2 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
        >
          {submitting ? "Saving…" : "Add medication"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

const inputClass =
  "w-full px-3 py-2 text-sm border border-slate-200 rounded-sm focus:border-trace-spo2 dark:bg-ink dark:border-ink-line dark:text-white";
