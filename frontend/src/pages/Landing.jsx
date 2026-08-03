import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const CHANNELS = [
  { label: "Pulse", unit: "bpm", value: "72", color: "#16A34A", key: "pulse" },
  { label: "Blood pressure", unit: "mmHg", value: "118/76", color: "#E11D48", key: "bp" },
  { label: "SpO₂", unit: "%", value: "98", color: "#0891B2", key: "spo2" },
  { label: "Resp. rate", unit: "/min", value: "16", color: "#D97706", key: "resp" },
  { label: "Temperature", unit: "°C", value: "36.8", color: "#7C3AED", key: "temp" },
];

export default function Landing() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-ink">
        <span className="font-mono text-sm text-slate-400">Loading VitalCare…</span>
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-ink text-slate-300">
      {/* ── Hero: one composition — brand, headline, support, CTAs, monitor visual ── */}
      <section className="relative min-h-screen flex flex-col overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            background:
              "radial-gradient(ellipse 80% 50% at 70% 40%, rgba(8,145,178,0.18), transparent 55%), radial-gradient(ellipse 60% 40% at 20% 80%, rgba(22,163,74,0.12), transparent 50%)",
          }}
        />

        <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-6">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-trace-pulse animate-pulse" />
            <span className="font-mono text-sm tracking-wide text-white">VitalCare</span>
          </div>
          <nav className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm text-slate-400 hover:text-white transition-colors px-3 py-2"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium px-4 py-2 rounded-sm bg-white text-ink hover:bg-slate-100 transition-colors"
            >
              Get started
            </Link>
          </nav>
        </header>

        <div className="relative z-10 flex-1 flex flex-col lg:flex-row items-stretch px-6 sm:px-10 pb-10 gap-10 lg:gap-16">
          <div className="flex flex-col justify-center max-w-xl landing-fade-in">
            <h1 className="font-mono text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold text-white tracking-tight leading-[1.15]">
              VitalCare
            </h1>
            <p className="mt-5 text-xl sm:text-2xl text-white/90 font-medium leading-snug max-w-md">
              Five channels. One ward view.
            </p>
            <p className="mt-4 text-base text-slate-400 leading-relaxed max-w-md">
              Record, score, and act on patient vitals the moment they&apos;re taken — built for nurses and student nurses.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-sm bg-trace-spo2 text-white hover:bg-cyan-600 transition-colors"
              >
                Create account
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-sm border border-ink-line text-slate-200 hover:border-slate-400 hover:text-white transition-colors"
              >
                Sign in to ward
              </Link>
            </div>
          </div>

          {/* Dominant visual: live bedside monitor plane */}
          <div className="flex-1 flex items-center justify-center lg:justify-end min-h-[280px] landing-fade-in-delay">
            <MonitorHero />
          </div>
        </div>

        <svg
          className="absolute bottom-0 left-0 right-0 w-full h-16 opacity-40"
          viewBox="0 0 1200 64"
          preserveAspectRatio="none"
          aria-hidden
        >
          <polyline
            className="landing-sweep"
            points="0,32 80,32 100,8 120,56 140,32 280,32 300,18 320,42 340,32 520,32 540,4 560,58 580,32 800,32 820,22 840,40 860,32 1200,32"
            fill="none"
            stroke="#16A34A"
            strokeWidth="1.5"
          />
        </svg>
      </section>

      {/* ── Channels ── */}
      <section className="bg-paper text-ink py-20 px-6 sm:px-10">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-semibold text-ink">Every vital, its own channel</h2>
          <p className="mt-2 text-slate-500 max-w-lg">
            The same colors and readouts you trust on a bedside monitor — across the ward dashboard.
          </p>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-slate-200 border border-slate-200">
            {CHANNELS.map((ch) => (
              <div key={ch.key} className="bg-paper relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: ch.color }} />
                <div className="pl-4 pr-3 py-5">
                  <p className="text-[11px] uppercase tracking-wider font-medium text-slate-500">{ch.label}</p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="readout text-2xl font-semibold text-ink">{ch.value}</span>
                    <span className="text-xs font-mono text-slate-400">{ch.unit}</span>
                  </div>
                  <svg viewBox="0 0 100 20" className="mt-2 w-full h-5" preserveAspectRatio="none" aria-hidden>
                    <polyline
                      className="trace-line"
                      points="0,14 10,14 16,4 22,16 28,10 40,10 46,3 52,14 64,14 70,8 76,14 100,14"
                      fill="none"
                      stroke={ch.color}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.55"
                    />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Capabilities ── */}
      <section className="bg-paper text-ink pb-20 px-6 sm:px-10 border-t border-slate-200">
        <div className="max-w-5xl mx-auto pt-16">
          <h2 className="text-2xl font-semibold text-ink">From reading to response</h2>
          <p className="mt-2 text-slate-500 max-w-lg">
            Clinical decision support that stays with the nurse at the bedside.
          </p>

          <ul className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
            <Capability
              accent="#16A34A"
              title="Early Warning Score"
              body="NEWS2-style scoring runs the instant a vital is saved — so deterioration surfaces before the next round."
            />
            <Capability
              accent="#DC2626"
              title="Live alert center"
              body="Threshold breaches fire in real time over Socket.IO. Critical events can notify the ward by email."
            />
            <Capability
              accent="#0891B2"
              title="Ward dashboard & reports"
              body="One view of patients, recent vitals, and alert load — plus PDF and CSV exports for handovers and audits."
            />
          </ul>
        </div>
      </section>

      {/* ── Closing CTA ── */}
      <section className="bg-ink-soft py-16 px-6 sm:px-10 border-t border-ink-line">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h2 className="text-xl font-semibold text-white">Ready for the ward?</h2>
            <p className="mt-1 text-sm text-slate-400">Open an account as a nurse or student nurse.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex px-5 py-2.5 text-sm font-medium rounded-sm bg-trace-spo2 text-white hover:bg-cyan-600 transition-colors"
            >
              Create account
            </Link>
            <Link
              to="/login"
              className="inline-flex px-5 py-2.5 text-sm font-medium rounded-sm border border-ink-line text-slate-200 hover:border-slate-400 hover:text-white transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-ink px-6 sm:px-10 py-8 border-t border-ink-line">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-trace-pulse" />
            <span className="font-mono text-slate-400">VitalCare</span>
          </div>
          <p>© {new Date().getFullYear()} VitalCare. For clinical use under qualified supervision.</p>
        </div>
      </footer>
    </div>
  );
}

function Capability({ accent, title, body }) {
  return (
    <li className="flex gap-5 py-6">
      <span className="mt-1.5 w-1 shrink-0 self-stretch rounded-full" style={{ backgroundColor: accent }} />
      <div>
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm text-slate-500 leading-relaxed max-w-2xl">{body}</p>
      </div>
    </li>
  );
}

function MonitorHero() {
  return (
    <div className="w-full max-w-lg border border-ink-line bg-ink/80 backdrop-blur-sm landing-monitor-glow">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-ink-line">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-trace-pulse animate-pulse" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">Live ward</span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">CH · 5</span>
      </div>

      <div className="p-5 space-y-5">
        <svg viewBox="0 0 400 100" className="w-full h-24" aria-hidden>
          <polyline
            className="landing-sweep"
            points="0,50 40,50 52,18 64,82 76,50 140,50 152,28 164,68 176,50 240,50 252,12 264,88 276,50 340,50 352,35 364,60 376,50 400,50"
            fill="none"
            stroke="#16A34A"
            strokeWidth="1.75"
            opacity="0.85"
          />
        </svg>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "HR", value: "72", color: "text-trace-pulse" },
            { label: "SpO2", value: "98", color: "text-trace-spo2" },
            { label: "EWS", value: "1", color: "text-trace-resp" },
          ].map((r) => (
            <div key={r.label}>
              <p className="text-[10px] uppercase tracking-wider text-slate-500">{r.label}</p>
              <p className={`readout text-2xl font-semibold ${r.color}`}>{r.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
