"use client";

import { useState, useMemo } from "react";
import { getFormatterForStat } from "@/lib/statFormatter";
import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";
import type { AggregatedStats } from "../../../../backend/src/misc_actions/extract_mc_stats";
import SelectMenu from "@/app/components/SelectMenu";
import type { MemberInstance } from "../../../../backend/src/models/member";
import MinecraftHead from "@/app/components/MinecraftHead";
import StatSearchCombobox, {
  type StatSelection,
} from "@/app/components/StatSearchCombobox";

export default function Statistics() {
  const {
    data: uuidmap,
    error: uuidmapError,
    mutate: mutateUuidmap,
  } = useSWR("/api/members/uuidmap", fetcher);
  const uuidToMemberMap: Record<string, MemberInstance> = uuidmap;
  const worlds = [
    "Spooncraft Season 5",
    "Spooncraft Season 4",
    "Spooncraft Season 3",
    "Spooncraft Season 2",
    "Spooncraft Season 1",
  ];

  const [selectedWorld, setSelectedWorld] = useState(worlds[0]);
  const {
    data: statistics,
    error: statisticsError,
    mutate: mutateStatistics,
  } = useSWR<AggregatedStats | null>(
    `https://files.grum.bot.nu/mcstats/${encodeURIComponent(selectedWorld)}.json`,
    fetcher,
  );

  const [selected, setSelected] = useState<StatSelection | null>(null);

  // Build leaderboard for currently selected stat
  const leaderboard = useMemo(() => {
    if (!statistics || !selected) return [];
    const categoryEntries = statistics[selected.category] ?? [];
    const statEntry = categoryEntries.find((s) => s.key === selected.stat);
    if (!statEntry) return [];
    return statEntry.values
      .map((v) => ({
        player: v.player,
        value: v.value,
        formatted: getFormatterForStat(selected.stat)(v.value),
      }))
      .sort((a, b) => b.value - a.value);
  }, [statistics, selected]);

  const isLoading = !uuidToMemberMap || !statistics;
  const showLeaderboard = selected && leaderboard.length > 0;

  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Statistics
      </h1>
      <div className="flex w-full flex-col gap-8">
        <div className="flex flex-col gap-5 rounded-3xl bg-background p-8 text-foreground shadow-xl/30 *:grow md:flex-row">
          <label className="font-bold">
            World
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

        <div className="flex flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
          {isLoading && (uuidmapError || statisticsError) ? (
            <ErrorState
              message="Couldn't load statistics."
              onRetry={() => {
                if (uuidmapError) mutateUuidmap();
                if (statisticsError) mutateStatistics();
              }}
            />
          ) : isLoading ? (
            Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="flex animate-pulse items-center justify-between p-4 odd:bg-stripe-1 even:bg-stripe-2"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="ml-7 h-5 w-6 rounded bg-foreground/20" />
                  <div className="size-8 rounded bg-foreground/20" />
                  <div className="flex h-12 flex-col justify-center gap-1 overflow-hidden">
                    <div className="h-5 w-32 rounded bg-foreground/20" />
                    <div className="h-4 w-48 rounded bg-foreground/10" />
                  </div>
                </div>
                <div className="mr-7 h-4 w-12 rounded bg-foreground/20" />
              </div>
            ))
          ) : !showLeaderboard ? (
            <div className="flex items-center justify-center p-12 opacity-50">
              Search for a statistic or click shuffle for a random one.
            </div>
          ) : (
            leaderboard.map((row, index) => {
              const discordMember =
                uuidToMemberMap[row.player.replaceAll("-", "")];

              const content = (
                <div className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span className="label-align min-w-14 text-right text-3xl font-bold">
                      {index + 1}.
                    </span>
                    <MinecraftHead uuid={row.player} className="size-8" />
                    <div className="flex flex-col overflow-hidden">
                      <span className="overflow-hidden font-mono text-xl font-bold text-nowrap text-ellipsis">
                        {discordMember
                          ? row.player.replaceAll("-", "") ===
                            discordMember?.javaId
                            ? discordMember?.javaUsername
                            : discordMember?.bedrockUsername
                          : "Unknown member"}
                      </span>
                      <span className="overflow-hidden font-mono text-sm text-nowrap text-ellipsis opacity-70">
                        {row.player}
                      </span>
                    </div>
                  </div>
                  <span className="pr-7 text-lg font-medium">
                    {row.formatted}
                  </span>
                </div>
              );

              if (!discordMember) {
                return (
                  <div
                    key={row.player}
                    className="odd:bg-stripe-1 even:bg-stripe-2"
                  >
                    {content}
                  </div>
                );
              }

              return (
                <Link
                  key={row.player}
                  className="odd:bg-stripe-1 even:bg-stripe-2"
                  href={`/discord/members/${discordMember.id}?season=${encodeURIComponent(selectedWorld)}&category=${encodeURIComponent(selected!.category)}&stat=${encodeURIComponent(selected!.stat)}`}
                >
                  <div className="transition-opacity hover:opacity-80 active:opacity-50">
                    {content}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
