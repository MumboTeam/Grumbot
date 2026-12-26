"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";
import { use, useEffect, useMemo } from "react";
import { notFound, useSearchParams } from "next/navigation";
import type { MemberInfo } from "../../../../../backend/src/api/routes/members";
import MemberHeader from "../../../components/member/MemberHeader";
import MemberStatistics from "../../../components/member/MemberStatistics";
import MinecraftAccounts from "../../../components/member/MinecraftAccounts";
import Modlogs from "../../../components/member/Modlogs";
import SpooncraftPersonalStats from "../../../components/member/SpooncraftPersonalStats";
import { decimalColorToHue } from "../../../components/member/utils";

export default function Member({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const searchParams = useSearchParams();

  const season = searchParams.get("season") || undefined;
  const category = searchParams.get("category") || undefined;
  const stat = searchParams.get("stat") || undefined;

  const {
    data: member,
    error,
    mutate,
  } = useSWR<MemberInfo, Error>(`/api/members/member?id=${id}`, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 5000,
    refreshInterval: 0,
  });

  useEffect(() => {
    if (member)
      document.title = `${member.displayname || member.username} - Members - Grumbot`;
  }, [member]);

  useEffect(() => {
    if (member?.color) {
      // member.color is a hex string
      const colorInt = parseInt(member.color.replace("#", ""), 16);
      const targetHue = decimalColorToHue(colorInt);
      document.documentElement.style.setProperty(
        "--custom-bg-hue",
        `${targetHue}deg`,
      );
    } else {
      document.documentElement.style.removeProperty("--custom-bg-hue");
    }

    return () => {
      document.documentElement.style.removeProperty("--custom-bg-hue");
    };
  }, [member]);

  const showModlogs = !!member?.infractions;
  const allowedContexts = useMemo(
    () =>
      Array.from(
        new Set(member?.infractions?.map((i) => i.context) || []),
      ).sort(),
    [member?.infractions],
  );

  if (error?.message == "404") notFound();

  if (!member && error)
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <div className="rounded-3xl bg-background text-foreground shadow-xl/30">
          <ErrorState
            message="Couldn't load this member."
            onRetry={() => mutate()}
          />
        </div>
      </div>
    );

  if (!member)
    return (
      <div className="flex h-full items-center justify-center p-16 text-foreground/50">
        Loading member data...
      </div>
    );

  return (
    <div className="flex flex-col gap-4 p-4 md:p-16">
      {/* <BackButton /> */}
      <div className="flex items-center justify-center">
        <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
          Profile
        </h1>
      </div>

      <MemberHeader member={member} />

      <div className="flex w-full flex-col gap-4 md:flex-row">
        <MinecraftAccounts member={member} />
        {showModlogs && allowedContexts && allowedContexts.length > 0 && (
          <div className="flex-3">
            <Modlogs
              infractions={member.infractions!}
              allowedContexts={allowedContexts}
            />
          </div>
        )}
      </div>

      <MemberStatistics member={member} />

      {(member.javaId || member.bedrockId) && (
        <SpooncraftPersonalStats
          member={member}
          initialSeason={season}
          initialCategory={category}
          initialStat={stat}
        />
      )}
    </div>
  );
}
