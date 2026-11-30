import { useState } from "react";

const empty = {
  fullName: "",
  age: "",
  gender: "female",
  hospitalNumber: "",
  ward: "",
  bedNumber: "",
  diagnosis: "",
  phoneNumber: "",
  emergencyContact: "",
  dateAdmitted: new Date().toISOString().slice(0, 10),
};

export default function PatientForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = "Save patient",
}) {
  const [form, setForm] = useState({
    ...empty,
    ...initialValues,
    dateAdmitted: initialValues?.dateAdmitted
      ? new Date(initialValues.dateAdmitted).toISOString().slice(0, 10)
      : empty.dateAdmitted,
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({ ...form, age: Number(form.age) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Field label="Full name" required value={form.fullName} onChange={update("fullName")} />
      <Field
        label="Age"
        type="number"
        min={0}
        max={130}
        required
        value={form.age}
        onChange={update("age")}
      />
      <SelectField
        label="Gender"
        value={form.gender}
        onChange={update("gender")}
        options={["female", "male", "other"]}
      />
      <Field
        label="Hospital number"
        required
        value={form.hospitalNumber}
        onChange={update("hospitalNumber")}
      />
      <Field label="Ward" required value={form.ward} onChange={update("ward")} />
      <Field label="Bed number" value={form.bedNumber || ""} onChange={update("bedNumber")} />
      <Field
        label="Diagnosis"
        value={form.diagnosis || ""}
        onChange={update("diagnosis")}
        className="md:col-span-2"
      />
      <Field
        label="Phone number"
        value={form.phoneNumber || ""}
        onChange={update("phoneNumber")}
      />
      <Field
        label="Emergency contact"
        value={form.emergencyContact || ""}
        onChange={update("emergencyContact")}
      />
      <Field
        label="Date admitted"
        type="date"
        value={form.dateAdmitted?.slice(0, 10) || ""}
        onChange={update("dateAdmitted")}
      />

      <div className="md:col-span-2 flex justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm text-slate-500 dark:text-slate-300 hover:text-ink dark:hover:text-white"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
        >
          {submitting ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      <input
        {...props}
        className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-sm focus:border-trace-spo2 dark:bg-ink dark:border-ink-line dark:text-white"
      />
    </label>
  );
}

function SelectField({ label, options, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      <select
        {...props}
        className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-sm focus:border-trace-spo2 dark:bg-ink dark:border-ink-line dark:text-white"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o.charAt(0).toUpperCase() + o.slice(1)}
          </option>
        ))}
      </select>
    </label>
  );
}
