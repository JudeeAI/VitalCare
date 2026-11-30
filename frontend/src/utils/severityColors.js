export const severityStyles = {
  normal: {
    dot: "bg-slate-400",
    text: "text-slate-600 dark:text-slate-300",
    bg: "bg-slate-50 dark:bg-ink-soft",
    border: "border-slate-200 dark:border-ink-line",
  },
  warning: {
    dot: "bg-amber-500",
    text: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/30",
    border: "border-amber-200 dark:border-amber-800/60",
  },
  critical: {
    dot: "bg-rose-600",
    text: "text-rose-700 dark:text-rose-400",
    bg: "bg-rose-50 dark:bg-rose-950/35",
    border: "border-rose-200 dark:border-rose-800/60",
  },
};

export function severityLabel(severity) {
  return severity ? severity.charAt(0).toUpperCase() + severity.slice(1) : "Normal";
}

export const traceColors = {
  pulse: "#16A34A",
  bp: "#E11D48",
  spo2: "#0891B2",
  resp: "#D97706",
  temp: "#7C3AED",
};
