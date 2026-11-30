import { useState } from "react";
import { Link } from "react-router-dom";
import { authService } from "../services/authService";
import { toast } from "react-toastify";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await authService.requestPasswordReset(email);
      setSent(true);
      if (response?.data?.devOnlyResetUrl) {
        setDevResetUrl(response.data.devOnlyResetUrl);
      }
      toast.success("If that account exists, reset instructions have been sent.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not process password reset request");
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

        <h2 className="text-xl font-semibold text-ink dark:text-white mb-1">Reset password</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Enter your ward account email and we&apos;ll send a reset link valid for 30 minutes.
        </p>

        {sent ? (
          <div className="space-y-4">
            <div className="p-4 rounded-sm border border-slate-200 dark:border-ink-line bg-white dark:bg-ink-soft text-sm text-slate-600 dark:text-slate-300">
              If an account exists for <strong>{email}</strong>, a reset link has been dispatched.
            </div>
            {devResetUrl && (
              <div className="p-3 rounded-sm border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300 break-all">
                <p className="font-semibold mb-1">Development shortcut (non-production only):</p>
                <a href={devResetUrl} className="underline">
                  {devResetUrl}
                </a>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@hospital.org"
                className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
            >
              {submitting ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="text-sm text-slate-500 dark:text-slate-400 mt-6">
          Remembered your password?{" "}
          <Link to="/login" className="font-medium text-ink dark:text-white hover:text-trace-spo2">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
