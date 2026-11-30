import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "nurse" });
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-paper-dark p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-trace-pulse" />
          <Link to="/" className="font-mono text-sm tracking-wide text-ink dark:text-white hover:text-trace-spo2">
            VitalCare
          </Link>
        </div>

        <h2 className="text-xl font-semibold text-ink dark:text-white mb-1">Create your account</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          For nurses and student nurses joining a ward.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Full name</span>
            <input
              required
              value={form.name}
              onChange={update("name")}
              className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Email</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={update("email")}
              className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={update("password")}
              className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Role</span>
            <select
              value={form.role}
              onChange={update("role")}
              className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
            >
              <option value="nurse">Nurse</option>
              <option value="student_nurse">Student nurse</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-sm text-slate-500 dark:text-slate-400 mt-6">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-ink dark:text-white hover:text-trace-spo2">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
