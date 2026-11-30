import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed. Check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-ink">
      {/* Left: brand panel with a live-monitor signature moment */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-10 text-slate-300">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-trace-pulse animate-pulse" />
          <Link to="/" className="font-mono text-sm tracking-wide text-white hover:text-slate-200">
            VitalCare
          </Link>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Monitoring, made legible</p>
          <h1 className="text-3xl font-semibold text-white max-w-md leading-snug">
            Five channels. One ward view. Every reading scored the moment it&apos;s taken.
          </h1>
          <svg viewBox="0 0 400 90" className="mt-8 w-full max-w-md">
            <polyline
              points="0,45 40,45 48,15 56,70 64,45 120,45 128,30 136,55 144,45 400,45"
              fill="none"
              stroke="#16A34A"
              strokeWidth="1.5"
              opacity="0.7"
            />
          </svg>
        </div>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} VitalCare. For clinical use under qualified supervision.
        </p>
      </div>

      {/* Right: auth card */}
      <div className="flex-1 flex items-center justify-center bg-paper dark:bg-paper-dark p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-trace-pulse" />
            <span className="font-mono text-sm tracking-wide text-ink dark:text-white">VitalCare</span>
          </div>

          <h2 className="text-xl font-semibold text-ink dark:text-white mb-1">Sign in</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Access your ward dashboard.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
                placeholder="you@hospital.org"
              />
            </label>
            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Password</span>
                <Link
                  to="/forgot-password"
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-trace-spo2"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 text-sm border border-slate-200 dark:border-ink-line rounded-sm bg-white dark:bg-ink dark:text-white focus:border-trace-spo2"
                placeholder="••••••••"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-medium rounded-sm bg-ink text-white hover:bg-ink-soft disabled:opacity-50"
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="text-sm text-slate-500 dark:text-slate-400 mt-6">
            New here?{" "}
            <Link to="/register" className="font-medium text-ink dark:text-white hover:text-trace-spo2">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
