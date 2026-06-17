"use client";

import { useState, useEffect } from "react";
import { getFormatterForStat } from "@/lib/statFormatter";
import Link from "next/link";
import useSWR from "swr";
import { AggregatedStats } from "../../../../src/misc_actions/import_mc_stats";
import SelectMenu from "@/app/components/SelectMenu";
import { MemberInstance } from "../../../../src/models/member";
import MinecraftHead from "@/app/components/MinecraftHead";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Statistics() {
  const { data: uuidmap } = useSWR("/api/members/uuidmap", fetcher);
  const uuidToMemberMap: Record<string, MemberInstance> = uuidmap;
  const worlds = [
    "Spooncraft Season 1",
    "Spooncraft Season 2",
    "Spooncraft Season 3",
    "Spooncraft Season 4",
    "Spooncraft Season 5",
  ];

  const [selectedWorld, setSelectedWorld] = useState(worlds[0]);
  const { data: statistics } = useSWR<AggregatedStats | null>(
    `/mcstats/${selectedWorld}.json`,
    fetcher,
  );

  const [selectedCategory, setSelectedCategory] =
    useState<keyof AggregatedStats>("minecraft:custom");
  const [selectedStat, setSelectedStat] = useState("");

  const statsForCategory = statistics?.[selectedCategory] ?? [];
  const statKeys = statsForCategory.map((s) => s.key).sort();

  const statEntry = statsForCategory.find((s) => s.key === selectedStat);

  useEffect(() => {
    if (statKeys && statKeys.length > 0) {
      setSelectedStat(statKeys[0]);
    }
  }, [selectedCategory, selectedWorld, statistics]);

  const leaderboard = statEntry
    ? statEntry.values
        .map((v) => ({
          player: v.player,
          value: v.value,
          formatted: getFormatterForStat(selectedStat)(v.value),
        }))
        .sort((a, b) => b.value - a.value)
    : [];

  const isLoading = !uuidToMemberMap || !statistics || leaderboard.length === 0;

  console.log(uuidToMemberMap);

  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Statistics
      </h1>
      <div className="flex w-full flex-col gap-8 overflow-hidden">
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

          <label className="font-bold">
            Category
            <SelectMenu
              disabled={isLoading}
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as keyof AggregatedStats)
              }
            >
              {isLoading
                ? null
                : (Object.keys(statistics) as (keyof AggregatedStats)[]).map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ),
                  )}
            </SelectMenu>
          </label>

          <label className="font-bold">
            Statistic
            <SelectMenu
              disabled={isLoading}
              key={selectedCategory}
              value={selectedStat || statKeys[0] || ""}
              onChange={(e) => setSelectedStat(e.target.value)}
            >
              {statKeys.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </SelectMenu>
          </label>
        </div>

        <div className="flex flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
          {isLoading
            ? Array.from({ length: 12 }).map((_, i) => (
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
            : leaderboard.map((row, index) => {
                const discordMember =
                  uuidToMemberMap[row.player.replaceAll("-", "")];

                return (
                  <Link
                    key={row.player}
                    className="odd:bg-stripe-1 even:bg-stripe-2"
                    href={
                      discordMember
                        ? `/discord/members/${discordMember?.id}`
                        : ""
                    }
                  >
                    <div className="flex items-center justify-between p-4 transition-opacity hover:opacity-80 active:opacity-50">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <span className="mt-1 min-w-14 text-right text-3xl font-bold">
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
                  </Link>
                );
              })}
        </div>
      </div>
    </div>
  );
}
