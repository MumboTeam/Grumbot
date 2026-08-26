"use client";

import useSWR from "swr";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import XpChart from "@/app/components/XpChart";
import MembershipChart from "@/app/components/MembershipChart";
import MessagesChart from "@/app/components/MessagesChart";
import { MemberInfo } from "../../../../src/api/routes/members";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const PRESETS = [
  { label: "1D", days: 1 },
  { label: "1W", days: 7 },
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
] as const;

type PresetLabel = (typeof PRESETS)[number]["label"];
type ActiveMode = PresetLabel | "custom";

// Format a Date as the yyyy-mm-dd string that <input type="date"> expects
function toDateInputValue(d: Date): string {
  return d.toISOString().slice(0, 10);
}

type XpResponse = {
  start: string;
  end: string;
  timestamps: string[];
  members: Record<string, number[]>;
  totals: Record<string, number>;
};

type MembershipResponse = {
  start: string;
  end: string;
  data: { timestamp: string; count: number }[];
};

type MessagesResponse = {
  start: string;
  end: string;
  timestamps: string[];
  members: Record<string, number[]>;
};

type HighlightMemberInfo = {
  id: string;
  displayname: string;
  avatar: string;
  color: string;
};

type BuildOfTheWeekResponse = {
  memberInfo: HighlightMemberInfo | null;
  imageUrls: string[];
  reactions: number;
  postedAt: string;
} | null;

type OnARollResponse = {
  memberInfo: HighlightMemberInfo | null;
  hours: number;
}[];

type MostImprovedResponse = {
  memberInfo: HighlightMemberInfo | null;
  ratio: number;
  thisWeekXp: number;
  baselineXp: number;
}[];

const xpFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

const xpCompactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Small avatar + name badge used inside highlight cards */
function MemberBadge({ info }: { info: HighlightMemberInfo }) {
  return (
    <Link
      href={`/discord/members/${info.id}`}
      className="flex items-center gap-2 transition-opacity hover:opacity-80"
    >
      <div className="size-7 shrink-0 overflow-hidden rounded-full bg-foreground/10">
        <img src={info.avatar} alt="" className="size-full object-cover" />
      </div>
      <span
        className="truncate text-sm font-semibold"
        style={{ color: info.color }}
      >
        {info.displayname}
      </span>
    </Link>
  );
}

export default function DiscordStatistics() {
  const [hoveredLine, setHoveredLine] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<ActiveMode>("1W");

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  // Custom date range state
  const today = toDateInputValue(new Date());
  const oneWeekAgo = toDateInputValue(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
  );
  const [customStart, setCustomStart] = useState(oneWeekAgo);
  const [customEnd, setCustomEnd] = useState(today);

  // ?start=&end=
  const rangeParams = useMemo(() => {
    const end = new Date();
    const params = new URLSearchParams();

    if (activeMode === "custom") {
      params.set("start", new Date(customStart + "T00:00:00").toISOString());
      params.set(
        "end",
        new Date(
          Math.min(
            new Date(customEnd + "T00:00:00").getTime() + 24 * 60 * 60 * 1000,
            Date.now(),
          ),
        ).toISOString(),
      );
    } else {
      const preset = PRESETS.find((p) => p.label === activeMode)!;
      params.set(
        "start",
        new Date(
          end.getTime() - preset.days * 24 * 60 * 60 * 1000,
        ).toISOString(),
      );
      params.set("end", end.toISOString());
    }

    return `?${params.toString()}`;
  }, [activeMode, customStart, customEnd]);

  const { data: xpData } = useSWR<XpResponse>(
    `/api/stats/xp${rangeParams}`,
    fetcher,
  );

  const { data: membershipData } = useSWR<MembershipResponse>(
    `/api/stats/membership${rangeParams}`,
    fetcher,
  );

  const { data: messagesData } = useSWR<MessagesResponse>(
    `/api/stats/messages${rangeParams}`,
    fetcher,
  );

  const top10Ids = useMemo(
    () => (xpData?.members ? Object.keys(xpData.members).slice(0, 10) : []),
    [xpData],
  );

  const batchUrl =
    top10Ids.length > 0 ? `/api/members/batch?ids=${top10Ids.join(",")}` : null;

  const { data: batchData } = useSWR<MemberInfo[]>(batchUrl, fetcher);

  const memberInfo: Record<string, MemberInfo> = useMemo(() => {
    if (!batchData || !Array.isArray(batchData)) return {};
    return Object.fromEntries(batchData.map((m) => [m.id, m]));
  }, [batchData]);

  const isReady = xpData && (!top10Ids.length || batchData);

  // Weekly highlight data — fixed windows, independent of the timeframe selector
  const { data: buildData, isLoading: buildLoading } =
    useSWR<BuildOfTheWeekResponse>("/api/stats/build-of-the-week", fetcher);
  const { data: rollData, isLoading: rollLoading } = useSWR<OnARollResponse>(
    "/api/stats/on-a-roll",
    fetcher,
  );
  const { data: improvedData, isLoading: improvedLoading } =
    useSWR<MostImprovedResponse>("/api/stats/most-improved", fetcher);

  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Statistics
      </h1>

      {/* Timeframe selector — all in one pill row */}
      <div className="flex flex-col items-center sm:flex-row">
        {/* Preset pills + Custom toggle */}
        <div className="flex items-center gap-1 rounded-2xl border border-foreground/10 bg-background p-1.5 shadow-xl/30">
          {PRESETS.map((preset) => {
            const isActive = activeMode === preset.label;
            return (
              <button
                key={preset.label}
                onClick={() => {
                  setHoveredLine(null);
                  setActiveMode(preset.label);
                }}
                className={`cursor-pointer rounded-xl px-4 py-1.5 text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-foreground text-background shadow"
                    : "text-foreground/50 hover:text-foreground/80"
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          {/* Divider */}
          <div className="mx-1 h-4 w-px bg-foreground/15" />

          {/* Custom toggle */}
          <button
            onClick={() => {
              setHoveredLine(null);
              setActiveMode("custom");
            }}
            className={`cursor-pointer rounded-xl px-4 py-1.5 text-sm font-semibold transition-all ${
              activeMode === "custom"
                ? "bg-foreground text-background shadow"
                : "text-foreground/50 hover:text-foreground/80"
            }`}
          >
            Custom
          </button>
        </div>

        {/* Date inputs — animated width so the pill bar slides instead of teleporting */}
        <motion.div
          initial={false}
          animate={{
            width: activeMode === "custom" ? "auto" : 0,
            opacity: activeMode === "custom" ? 1 : 0,
          }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          <div className="mt-2 flex items-center gap-2 rounded-2xl border border-foreground/10 bg-background p-1.5 shadow-xl/30 sm:mt-0 sm:ml-2">
            <input
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => setCustomStart(e.target.value)}
              className="cursor-pointer rounded-xl bg-foreground/8 px-3 py-1.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-foreground/12 focus:bg-foreground/12"
            />
            <span className="px-0.5 text-sm text-foreground/30">→</span>
            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={today}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="cursor-pointer rounded-xl bg-foreground/8 px-3 py-1.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-foreground/12 focus:bg-foreground/12"
            />
          </div>
        </motion.div>
      </div>

      <div className="flex w-full flex-col gap-6 lg:flex-row">
        {/*Chart*/}
        <div className="flex-1 overflow-hidden rounded-3xl bg-background p-6 text-foreground shadow-xl/30">
          <h2 className="mb-1 text-xl font-bold">XP</h2>

          {isReady ? (
            <XpChart
              timestamps={xpData.timestamps}
              top10Ids={top10Ids}
              members={xpData.members}
              memberInfo={memberInfo}
              hoveredLine={hoveredLine}
              setHoveredLine={setHoveredLine}
            />
          ) : (
            <div className="flex h-[400px] animate-pulse items-center justify-center rounded-xl bg-foreground/5">
              <span className="text-sm opacity-30">Loading chart…</span>
            </div>
          )}
        </div>

        {/*Leaderboard*/}
        <div className="relative w-full shrink-0 lg:w-72">
          <div className="flex h-full flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30 lg:absolute lg:inset-0">
            <h2 className="shrink-0 p-6 pb-3 text-xl font-bold">Top 10</h2>

            <div className="flex-1 overflow-y-auto">
              {isReady
                ? top10Ids.map((id, index) => {
                    const info = memberInfo[id];
                    const name = info?.displayname ?? id;
                    const color = info?.color ?? "#888888";
                    const gain = xpData.totals[id] ?? 0;

                    const isMuted =
                      hoveredLine !== null && hoveredLine !== name;

                    return (
                      <Link
                        key={id}
                        href={`/discord/members/${id}`}
                        className={`flex items-center gap-3 px-5 py-3 transition-opacity odd:bg-stripe-1 even:bg-stripe-2 active:opacity-50 ${
                          isMuted ? "opacity-20" : "hover:opacity-80"
                        }`}
                        style={{ borderLeft: `3px solid ${color}` }}
                        onMouseEnter={() => setHoveredLine(name)}
                        onMouseLeave={() => {
                          setHoveredLine((prev) =>
                            prev === name ? null : prev,
                          );
                        }}
                      >
                        <span className="w-5 shrink-0 text-right text-sm font-bold opacity-40">
                          {index + 1}
                        </span>

                        <div className="size-8 shrink-0 overflow-hidden rounded-full bg-foreground/10">
                          {info?.avatar && (
                            <img
                              src={info.avatar}
                              alt=""
                              className="size-full object-cover"
                            />
                          )}
                        </div>

                        <div className="flex min-w-0 flex-col">
                          <span
                            className="truncate text-sm font-semibold"
                            style={{ color }}
                          >
                            {name}
                          </span>
                          <span className="text-xs opacity-50">
                            {xpFormatter.format(gain)} XP
                          </span>
                        </div>
                      </Link>
                    );
                  })
                : Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex animate-pulse items-center gap-3 px-5 py-3 odd:bg-stripe-1 even:bg-stripe-2"
                    >
                      <div className="h-4 w-4 rounded bg-foreground/20" />
                      <div className="size-8 rounded-full bg-foreground/20" />
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="h-4 w-28 rounded bg-foreground/20" />
                        <div className="h-3 w-16 rounded bg-foreground/10" />
                      </div>
                    </div>
                  ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-6 sm:flex-row">
        {/* Membership count */}
        <div className="flex-1 overflow-hidden rounded-3xl bg-background p-6 text-foreground shadow-xl/30">
          <h2 className="mb-1 text-xl font-bold">Membership</h2>
          {/* <p className="mb-4 text-xs opacity-40">Total members this week</p> */}
          {membershipData?.data ? (
            <MembershipChart data={membershipData.data} />
          ) : (
            <div className="flex h-[220px] animate-pulse items-center justify-center rounded-xl bg-foreground/5">
              <span className="text-sm opacity-30">Loading…</span>
            </div>
          )}
        </div>

        {/* Messages per hour */}
        <div className="flex-1 overflow-hidden rounded-3xl bg-background p-6 text-foreground shadow-xl/30">
          <h2 className="mb-1 text-xl font-bold">Messages</h2>
          {/* <p className="mb-4 text-xs opacity-40">Server messages per hour this week</p> */}
          {messagesData?.timestamps && messagesData?.members ? (
            <MessagesChart
              timestamps={messagesData.timestamps}
              members={messagesData.members}
            />
          ) : (
            <div className="flex h-[220px] animate-pulse items-center justify-center rounded-xl bg-foreground/5">
              <span className="text-sm opacity-30">Loading…</span>
            </div>
          )}
        </div>
      </div>

      {/* Last 7 Days Section */}
      <div className="flex w-full flex-col gap-6 rounded-3xl bg-background p-6 text-foreground shadow-xl/30 lg:p-8">
        <div className="flex w-full items-center gap-4 pt-2 pb-2">
          <div className="h-px flex-1 bg-foreground/10" />
          <span className="text-lg font-semibold tracking-widest text-foreground uppercase">
            Last 7 Days
          </span>
          <div className="h-px flex-1 bg-foreground/10" />
        </div>

        {/* Build of the Week */}
        <div className="w-full">
          {buildLoading ? (
            <div className="flex h-64 animate-pulse items-center justify-center rounded-2xl bg-foreground/5 sm:h-96">
              <span className="text-sm opacity-30">Loading…</span>
            </div>
          ) : !buildData ? (
            <div className="flex h-64 items-center justify-center rounded-2xl bg-foreground/5 sm:h-96">
              <span className="text-sm opacity-30">
                No builds posted recently
              </span>
            </div>
          ) : (
            <button
              onClick={() => openLightbox(0)}
              className="group relative block h-64 w-full cursor-pointer overflow-hidden rounded-2xl text-left sm:h-96"
            >
              <img
                src={buildData.imageUrls[0]}
                alt="Build of the week"
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {/* Overlay */}
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-background/90 via-background/20 to-transparent p-6 sm:p-8">
                <h3 className="sm:text-md mb-4 text-2xl font-bold text-foreground">
                  Top Recent Build
                </h3>
                <div className="flex w-full flex-row items-end justify-between gap-4">
                  {buildData.memberInfo && (
                    <div className="w-fit rounded-full border border-foreground/10 bg-stripe-2/90 px-3 py-1.5 backdrop-blur-md dark:bg-background/40">
                      <MemberBadge info={buildData.memberInfo} />
                    </div>
                  )}
                  <div className="flex items-end gap-2 text-foreground">
                    <span className="text-5xl font-bold drop-shadow-md">
                      {buildData.reactions}
                    </span>
                    <span className="mb-1 text-3xl drop-shadow">🔥</span>
                  </div>
                </div>
              </div>
              {/* Multi-image thingy */}
              {buildData.imageUrls.length > 1 && (
                <div className="absolute top-4 right-4 rounded-full bg-background/50 px-3 py-1.5 text-xs font-bold text-foreground backdrop-blur-md">
                  1 / {buildData.imageUrls.length}
                </div>
              )}
            </button>
          )}
        </div>

        {/* <div className="my-2 h-px w-full bg-foreground/10" /> */}

        <div className="flex w-full flex-col gap-6 sm:flex-row sm:gap-0">
          {/* Current Streaks */}
          <div className="flex flex-1 flex-col text-foreground sm:border-r sm:border-foreground/10 sm:pr-8">
            <h3 className="mb-6 text-xl font-bold text-foreground/80">
              Current Streaks
            </h3>
            {rollLoading ? (
              <div className="flex h-20 animate-pulse items-center justify-center rounded-xl bg-foreground/5">
                <span className="text-sm opacity-30">Loading…</span>
              </div>
            ) : !rollData || rollData.length === 0 ? (
              <div className="flex h-20 items-center justify-center">
                <span className="text-sm opacity-30">
                  No active streaks right now.
                </span>
              </div>
            ) : (
              <div className="flex flex-col">
                {rollData.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between px-5 py-4 odd:bg-stripe-1 even:bg-stripe-2"
                  >
                    {item.memberInfo && <MemberBadge info={item.memberInfo} />}
                    <div className="flex shrink-0 items-center gap-1.5 pl-4">
                      <span className="text-4xl font-bold">{item.hours}</span>
                      <span className="text-sm font-medium opacity-50">
                        consecutive hours
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Most Improved */}
          <div className="flex flex-1 flex-col text-foreground sm:pl-8">
            <h3 className="mb-6 text-xl font-bold text-foreground/80">
              Most Improved
            </h3>
            {improvedLoading ? (
              <div className="flex h-20 animate-pulse items-center justify-center rounded-xl bg-foreground/5">
                <span className="text-sm opacity-30">Loading…</span>
              </div>
            ) : !improvedData ||
              improvedData.filter((i) => i.ratio >= 1).length === 0 ? (
              <div className="flex h-20 items-center justify-center">
                <span className="text-sm opacity-30">
                  Everyone's holding steady recently
                </span>
              </div>
            ) : (
              <div className="flex flex-col">
                {improvedData
                  .filter((i) => i.ratio >= 1)
                  .map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between px-5 py-4 odd:bg-stripe-1 even:bg-stripe-2"
                    >
                      <div className="flex flex-col gap-2">
                        {item.memberInfo && (
                          <MemberBadge info={item.memberInfo} />
                        )}
                        <div className="flex gap-3 text-xs font-medium opacity-50">
                          <span>
                            Last 7d:{" "}
                            {xpCompactFormatter.format(item.thisWeekXp)} XP
                          </span>
                          <span>·</span>
                          <span>
                            Avg:{" "}
                            {xpCompactFormatter.format(
                              Math.round((item.baselineXp / 30) * 7),
                            )}{" "}
                            XP/week
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 pl-4">
                        <span className="text-4xl font-bold">
                          {item.ratio}×
                        </span>
                        <span className="text-sm font-medium opacity-50">
                          weekly avg
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {lightboxOpen && buildData && buildData.imageUrls.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              className="absolute top-6 right-6 p-2 text-white/50 transition-colors hover:text-white"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(false);
              }}
            >
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <motion.img
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", duration: 0.75, bounce: 0.2 }}
              src={buildData.imageUrls[lightboxIndex]}
              alt="Gallery image"
              className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            {buildData.imageUrls.length > 1 && (
              <>
                <button
                  className="absolute top-1/2 left-6 -translate-y-1/2 rounded-full bg-black/40 p-4 text-white backdrop-blur-md transition-colors hover:bg-black/60"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex(
                      (prev) =>
                        (prev - 1 + buildData.imageUrls.length) %
                        buildData.imageUrls.length,
                    );
                  }}
                >
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <button
                  className="absolute top-1/2 right-6 -translate-y-1/2 rounded-full bg-black/40 p-4 text-white backdrop-blur-md transition-colors hover:bg-black/60"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex(
                      (prev) => (prev + 1) % buildData.imageUrls.length,
                    );
                  }}
                >
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-4 py-2 text-sm font-medium text-white backdrop-blur-md">
                  {lightboxIndex + 1} / {buildData.imageUrls.length}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
