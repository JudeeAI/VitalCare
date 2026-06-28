export const severityStyles = {
  normal: { dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50", border: "border-slate-200" },
  warning: { dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200" },
  critical: { dot: "bg-rose-600", text: "text-rose-700", bg: "bg-rose-50", border: "border-rose-200" },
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
