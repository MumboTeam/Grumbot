"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  TooltipContentProps,
} from "recharts";

type DataPoint = { timestamp: string; count: number };

type Props = {
  data: DataPoint[];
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
        {payload[0].value?.toLocaleString()} members
      </span>
    </div>
  );
}

export default function MembershipChart({ data }: Props) {
  const midnightTicks: string[] = [];
  let previousDate = -1;

  for (const { timestamp } of data) {
    const d = new Date(timestamp);
    const currentDate = d.getDate();
    if (previousDate !== -1 && currentDate !== previousDate) {
      midnightTicks.push(formatTimestamp(timestamp));
    }
    previousDate = currentDate;
  }

  const chartData = data.map(({ timestamp, count }) => ({
    ts: formatTimestamp(timestamp),
    count,
  }));

  const counts = chartData.map((d) => d.count);
  const minCount = Math.min(...counts);
  const maxCount = Math.max(...counts);
  const padding = Math.max(1, Math.round((maxCount - minCount) * 0.1));

  return (
    <div style={{ width: "100%", height: 220 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id="membershipGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />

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
            domain={[minCount - padding, maxCount + padding]}
            tickFormatter={(v) => v.toLocaleString()}
          />

          <Tooltip
            content={CustomTooltip}
            wrapperStyle={{ pointerEvents: "none" }}
            cursor={{
              stroke: "currentColor",
              strokeOpacity: 0.2,
              strokeWidth: 1,
            }}
            isAnimationActive={false}
          />

          <Area
            type="monotone"
            dataKey="count"
            stroke="#818cf8"
            strokeWidth={2}
            fill="url(#membershipGradient)"
            dot={false}
            isAnimationActive={true}
            animationDuration={800}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
