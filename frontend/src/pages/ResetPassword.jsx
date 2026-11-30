import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { authService } from "../services/authService";
import { toast } from "react-toastify";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPassword(token, password);
      toast.success("Password updated. Please sign in.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid or expired reset token");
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

        <h2 className="text-xl font-semibold text-ink dark:text-white mb-1">Choose a new password</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Must be at least 6 characters long.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">New password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Confirm password
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
          >
            {submitting ? "Updating…" : "Update password"}
          </button>
        </form>
      </div>
    </div>
  );
}
