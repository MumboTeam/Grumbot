"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";
import SelectMenu from "@/app/components/SelectMenu";
import StatSearchCombobox, {
  type StatSelection,
  CATEGORY_ORDER,
  CATEGORY_LABELS,
} from "@/app/components/StatSearchCombobox";
import { getFormatterForStat } from "@/lib/statFormatter";
import type { MemberInfo } from "../../../../backend/src/api/routes/members";
import type {
  AggregatedStats,
  MinecraftStatCategory,
} from "../../../../backend/src/misc_actions/extract_mc_stats";
import { translateStatKey } from "@/lib/statTranslation";

interface PersonalStat {
  category: MinecraftStatCategory;
  stat: string;
  value: number;
  formatted: string;
}

interface Props {
  member: MemberInfo;
  initialSeason?: string;
  initialCategory?: string;
  initialStat?: string;
}

export default function SpooncraftPersonalStats({
  member,
  initialSeason,
  initialCategory,
  initialStat,
}: Props) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const worlds = [
    "Spooncraft Season 5",
    "Spooncraft Season 4",
    "Spooncraft Season 3",
    "Spooncraft Season 2",
    "Spooncraft Season 1",
  ];

  // scroll to section when linked from the statistics page
  useEffect(() => {
    if (initialStat && sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [initialStat]);

  const [selectedWorld, setSelectedWorld] = useState(
    initialSeason && worlds.includes(initialSeason) ? initialSeason : worlds[0],
  );

  const {
    data: statistics,
    error,
    mutate,
  } = useSWR<AggregatedStats | null>(
    `https://files.grum.bot.nu/mcstats/${encodeURIComponent(selectedWorld)}.json`,
    fetcher,
  );

  // Get stat to show from query if provided
  const initialSelection: StatSelection | null =
    initialCategory && initialStat
      ? {
          category: initialCategory as MinecraftStatCategory,
          stat: initialStat,
        }
      : null;

  const [selected, setSelected] = useState<StatSelection | null>(
    initialSelection,
  );

  const playerUuid = useMemo(() => {
    if (member.javaId) return member.javaId;
    else if (member.bedrockId)
      return parseInt(member.bedrockId).toString(16).padStart(32, "0");
  }, [member.javaId, member.bedrockId]);

  // Build across all categories
  const allPersonalStats = useMemo<PersonalStat[]>(() => {
    if (!statistics) return [];
    const result: PersonalStat[] = [];
    for (const cat of CATEGORY_ORDER) {
      const entries = statistics[cat] ?? [];
      for (const entry of entries) {
        for (const val of entry.values) {
          const cleanUuid = val.player.replaceAll("-", "");
          if (playerUuid === cleanUuid) {
            result.push({
              category: cat,
              stat: entry.key,
              value: val.value,
              formatted: getFormatterForStat(entry.key)(val.value),
            });
          }
        }
      }
    }
    return result;
  }, [statistics, playerUuid]);

  // If a specific stat is selected, filter to iit
  // Otherwise show all
  const displayStats = useMemo(() => {
    if (selected) {
      return allPersonalStats.filter(
        (s) => s.category === selected.category && s.stat === selected.stat,
      );
    }
    return allPersonalStats;
  }, [allPersonalStats, selected]);

  // Group by category
  const groupedStats = useMemo(() => {
    const groups: { category: MinecraftStatCategory; items: PersonalStat[] }[] =
      [];
    for (const cat of CATEGORY_ORDER) {
      const items = displayStats
        .filter((s) => s.category === cat)
        .sort((a, b) => b.value - a.value);
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    }
    return groups;
  }, [displayStats]);

  const isLoading = !statistics;

  return (
    <div
      ref={sectionRef}
      className="flex w-full flex-col gap-4 rounded-3xl bg-background p-6 text-foreground shadow-xl/30"
    >
      <div className="flex w-full flex-col items-center justify-between gap-4 px-2 sm:flex-row">
        <h3 className="text-2xl font-bold">Spooncraft Statistics</h3>
      </div>

      <div className="flex flex-col gap-4 md:flex-row">
        <label className="font-bold">
          Season
          <SelectMenu
            value={selectedWorld}
            onChange={(e) => setSelectedWorld(e.target.value)}
          >
            {worlds.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </SelectMenu>
        </label>

        <div className="flex flex-col font-bold md:flex-2">
          Statistic
          <span className="font-normal">
            <StatSearchCombobox
              statistics={statistics ?? null}
              selected={selected}
              onSelect={setSelected}
            />
          </span>
        </div>
      </div>

      {/* Stats display */}
      <div className="flex flex-col overflow-hidden rounded-xl">
        {isLoading && error ? (
          <ErrorState
            message="Couldn't load statistics for this season."
            onRetry={() => mutate()}
          />
        ) : isLoading ? (
          <div className="flex animate-pulse items-center justify-center p-8">
            <span className="text-sm opacity-30">Loading statistics…</span>
          </div>
        ) : groupedStats.length === 0 ? (
          <div className="flex items-center justify-center p-8 opacity-50">
            {selected
              ? "No data found for this statistic."
              : "No statistics found for this player in this season."}
          </div>
        ) : (
          groupedStats.map((group) => (
            <div key={group.category}>
              <div className="bg-foreground/5 px-4 py-2 text-xs font-bold tracking-wider uppercase opacity-60">
                {CATEGORY_LABELS[group.category]}
              </div>
              {group.items.map((stat) => (
                <div
                  key={`${stat.category}:${stat.stat}`}
                  className="flex items-center justify-between px-4 py-3 odd:bg-stripe-1 even:bg-stripe-2"
                >
                  <span className="font-mono text-sm">
                    {translateStatKey(stat.stat)}
                  </span>
                  <span className="font-medium">{stat.formatted}</span>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
