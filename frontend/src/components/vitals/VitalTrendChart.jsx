import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { formatDateTime } from "../../utils/formatDate";

/**
 * Renders a trend line for one or two related metrics (e.g. systolic +
 * diastolic BP) from a patient's vitals history.
 */
export default function VitalTrendChart({ data, title, lines, unit }) {
  const chartData = data.map((v) => ({
    ...v,
    label: formatDateTime(v.recordedAt),
  }));

  return (
    <div className="bg-white dark:bg-ink-soft rounded-sm shadow-card border border-slate-200 dark:border-ink-line p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-ink dark:text-white">{title}</h3>
        {unit && <span className="text-xs font-mono text-slate-400">{unit}</span>}
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EB" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94A3B8" }} />
          <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 4, borderColor: "#E4E7EB" }}
            labelStyle={{ fontFamily: "IBM Plex Mono" }}
          />
          {lines.map((l) => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.name}
              stroke={l.color}
              strokeWidth={2}
              dot={{ r: 2 }}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
