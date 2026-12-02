"use client";

import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { TooltipContentProps, TooltipValueType } from "recharts";
import type { MemberInfo } from "../../../backend/src/api/routes/members";

type Props = {
  timestamps: string[];
  top10Ids: string[];
  members: Record<string, number[]>;
  memberInfo: Record<string, MemberInfo>;
  hoveredLine: string | null;
  setHoveredLine: (val: string | null) => void;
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

function formatXp(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

type CustomTooltipProps = Partial<
  TooltipContentProps<TooltipValueType, string>
> & {
  hoveredLine: string | null;
};

function CustomTooltip({
  active,
  payload,
  label,
  hoveredLine,
}: CustomTooltipProps) {
  if (!active || !payload?.length || !hoveredLine) return null;

  // Just grab the hovered line's payload entry
  const target = payload.find((entry) => entry.name === hoveredLine);
  if (!target) return null;

  const value = typeof target.value === "number" ? target.value : 0;

  return (
    <div className="pointer-events-none rounded-xl border border-foreground/10 bg-background px-4 py-3 text-sm text-foreground shadow-xl">
      <p className="mb-2 font-semibold opacity-60">{label}</p>
      <div className="flex items-center gap-2">
        <span
          className="inline-block size-2 shrink-0 rounded-full"
          style={{ backgroundColor: target.color }}
        />
        <span className="font-medium">{target.name}</span>
        <span className="ml-auto pl-4 opacity-70">{formatXp(value)} XP</span>
      </div>
    </div>
  );
}

export default function XpChart({
  timestamps,
  top10Ids,
  members,
  memberInfo,
  hoveredLine,
  setHoveredLine,
}: Props) {
  const [initialAnimation, setInitialAnimation] = useState(true);

  // Disable the default animation after the chart has a chance to load in so hoveres don't look wierd
  useEffect(() => {
    const drawTimer = setTimeout(() => setInitialAnimation(false), 2000);
    return () => clearTimeout(drawTimer);
  }, []);

  // calculate the initial xp aheade of time so we don't have to do it for each timestamp
  const initialXpMap = top10Ids.reduce(
    (acc, id) => {
      acc[id] = members[id]?.[0] ?? 0;
      return acc;
    },
    {} as Record<string, number>,
  );

  const data = timestamps.map((ts, i) => {
    const point: Record<string, string | number> = { ts: formatTimestamp(ts) };

    for (const id of top10Ids) {
      const name = memberInfo[id]?.displayname ?? id;
      const currentXp = members[id]?.[i] ?? 0;
      point[name] = currentXp - initialXpMap[id];
    }
    return point;
  });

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

  return (
    <div style={{ width: "100%", height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
          onMouseLeave={() => setHoveredLine(null)}
        >
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />

          <XAxis
            dataKey="ts"
            ticks={midnightTicks}
            tickFormatter={(val) => val.split(",")[0]}
            tick={{ fontSize: 11, fill: "currentColor", opacity: 0.5 }}
            tickLine={true}
            axisLine={false}
            interval="equidistantPreserveStart"
          />

          <YAxis
            tick={{ fontSize: 11, fill: "currentColor", opacity: 0.5 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={formatXp}
            width={48}
          />

          <Tooltip
            content={<CustomTooltip hoveredLine={hoveredLine} />}
            wrapperStyle={{ pointerEvents: "none" }}
            cursor={false}
            isAnimationActive={false}
          />

          {top10Ids.map((id) => {
            const info = memberInfo[id];
            const name = info?.displayname ?? id;
            const color = info?.color ?? "#888888";

            const isHovered = hoveredLine === name;
            const isMuted = hoveredLine !== null && !isHovered;

            return (
              <Line
                key={id}
                type="monotone"
                dataKey={name}
                stroke={color}
                strokeWidth={3}
                strokeOpacity={isMuted ? 0.15 : 1}
                dot={false}
                isAnimationActive={initialAnimation}
                onMouseEnter={() => setHoveredLine(name)}
                activeDot={isHovered ? { r: 5, strokeWidth: 0 } : false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
