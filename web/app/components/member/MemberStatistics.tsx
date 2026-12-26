"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";
import TimeframeSelector, {
  useTimeframe,
} from "@/app/components/TimeframeSelector";
import XpChart from "@/app/components/XpChart";
import MessagesChart from "@/app/components/MessagesChart";
import type { MemberInfo } from "../../../../backend/src/api/routes/members";

type XpResponse = {
  start: string;
  end: string;
  timestamps: string[];
  members: Record<string, number[]>;
  totals: Record<string, number>;
};

type MessagesResponse = {
  start: string;
  end: string;
  timestamps: string[];
  members: Record<string, number[]>;
};

export default function MemberStatistics({ member }: { member: MemberInfo }) {
  const timeframe = useTimeframe();
  const { rangeParams } = timeframe;
  const [hoveredLine, setHoveredLine] = useState<string | null>(null);

  const {
    data: xpData,
    error: xpError,
    mutate: mutateXp,
  } = useSWR<XpResponse>(
    `/api/stats/xp${rangeParams}&memberId=${member.id}`,
    fetcher,
  );

  const {
    data: messagesData,
    error: messagesError,
    mutate: mutateMessages,
  } = useSWR<MessagesResponse>(
    `/api/stats/messages${rangeParams}&memberId=${member.id}`,
    fetcher,
  );

  return (
    <div className="flex w-full flex-col gap-4 rounded-3xl bg-background p-6 text-foreground shadow-xl/30">
      <div className="flex w-full flex-col items-center justify-between gap-4 px-2 sm:flex-row">
        <h3 className="text-2xl font-bold">Statistics</h3>
        <TimeframeSelector
          state={timeframe}
          className="flex items-center gap-1 rounded-2xl bg-foreground/10 p-1.5"
        />
      </div>

      <div className="flex w-full flex-col gap-4 lg:flex-row">
        {/* XP Chart */}
        <div className="flex-1 overflow-hidden rounded-3xl bg-foreground/10 p-6 text-foreground shadow-xl/30">
          <h3 className="mb-1 text-xl font-bold">XP</h3>
          {xpData ? (
            <XpChart
              timestamps={xpData.timestamps}
              top10Ids={[member.id]}
              members={xpData.members}
              memberInfo={{ [member.id]: member }}
              hoveredLine={hoveredLine}
              setHoveredLine={setHoveredLine}
            />
          ) : xpError ? (
            <ErrorState
              message="Couldn't load this chart."
              onRetry={() => mutateXp()}
              className="h-[400px]"
            />
          ) : (
            <div className="flex h-[400px] animate-pulse items-center justify-center rounded-xl bg-foreground/5">
              <span className="text-sm opacity-30">Loading chart…</span>
            </div>
          )}
        </div>

        {/* Messages Chart */}
        <div className="flex-1 overflow-hidden rounded-3xl bg-foreground/10 p-6 text-foreground shadow-xl/30">
          <h3 className="mb-1 text-xl font-bold">Messages</h3>
          {messagesData ? (
            <MessagesChart
              timestamps={messagesData.timestamps}
              members={messagesData.members}
              height={400}
            />
          ) : messagesError ? (
            <ErrorState
              message="Couldn't load this chart."
              onRetry={() => mutateMessages()}
              className="h-[400px]"
            />
          ) : (
            <div className="flex h-[400px] animate-pulse items-center justify-center rounded-xl bg-foreground/5">
              <span className="text-sm opacity-30">Loading chart…</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
