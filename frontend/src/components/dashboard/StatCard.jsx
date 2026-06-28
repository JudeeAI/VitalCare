/**
 * StatCard — the dashboard's signature element. Modeled on a bedside
 * monitor's individual vital channel: a colored channel bar, a mono
 * digital readout, and a faint animated trace line beneath it.
 */
export default function StatCard({ label, value, unit, color = "#16A34A", sublabel }) {
  return (
    <div className="relative bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line overflow-hidden">
      <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: color }} />
      <div className="pl-4 pr-3 py-4">
        <p className="text-[11px] uppercase tracking-wider font-medium text-slate-500">{label}</p>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="readout text-3xl font-semibold text-ink dark:text-white">{value}</span>
          {unit && <span className="text-xs font-mono text-slate-400">{unit}</span>}
        </div>
        {sublabel && <p className="text-xs text-slate-400 mt-1">{sublabel}</p>}

        <svg viewBox="0 0 120 24" className="mt-2 w-full h-6" preserveAspectRatio="none">
          <polyline
            className="trace-line"
            points="0,18 12,18 18,6 24,20 30,12 42,12 48,4 54,18 66,18 72,10 78,18 120,18"
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.55"
          />
        </svg>
      </div>
    </div>
  );
}
