"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  TooltipContentProps,
} from "recharts";

type Props = {
  timestamps: string[];
  members: Record<string, number[]>;
  height?: number;
};

function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function CustomTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="pointer-events-none rounded-xl border border-foreground/10 bg-background px-4 py-3 text-sm text-foreground shadow-xl">
      <p className="mb-1 font-semibold opacity-60">{label}</p>
      <span className="font-medium">
        {payload[0].value?.toLocaleString()} messages
      </span>
    </div>
  );
}

export default function MessagesChart({
  timestamps,
  members,
  height = 220,
}: Props) {
  const midnightTicks: string[] = [];
  let previousDate = -1;

  for (const ts of timestamps) {
    const d = new Date(ts);
    const currentDate = d.getDate();
    if (previousDate !== -1 && currentDate !== previousDate) {
      midnightTicks.push(formatTimestamp(ts));
    }
    previousDate = currentDate;
  }

  const chartData = timestamps.map((ts, i) => {
    // Sum messages across all members for this hour
    const total = Object.values(members).reduce(
      (sum, values) => sum + (values[i] ?? 0),
      0,
    );
    return { ts: formatTimestamp(ts), total };
  });

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id="messagesGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.85} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0.35} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            strokeOpacity={0.15}
            vertical={false}
          />

          <XAxis
            dataKey="ts"
            ticks={midnightTicks}
            tickFormatter={(val) => val.split(",")[0]}
            tick={{ fontSize: 10, fill: "currentColor", opacity: 0.5 }}
            tickLine={true}
            axisLine={false}
            interval="equidistantPreserveStart"
          />

          <YAxis
            tick={{ fontSize: 10, fill: "currentColor", opacity: 0.5 }}
            tickLine={false}
            axisLine={false}
            width={44}
            tickFormatter={(v) => v.toLocaleString()}
          />

          <Tooltip
            content={CustomTooltip}
            wrapperStyle={{ pointerEvents: "none" }}
            cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
            isAnimationActive={false}
          />

          <Bar
            dataKey="total"
            fill="url(#messagesGradient)"
            radius={[3, 3, 0, 0]}
            isAnimationActive={true}
            animationDuration={800}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
