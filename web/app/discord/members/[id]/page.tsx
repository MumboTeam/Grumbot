"use client";

import useSWR from "swr";
import type { MemberInfo } from "../../../../../src/api/routes/members";
import type { CaseInstance } from "../../../../../src/models/case";
import { use, useEffect, useState } from "react";
import BackButton from "@/app/components/BackButton";
import useUser from "@/app/hooks/useUser";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { RoleColors } from "discord.js";
import MinecraftHead from "@/app/components/MinecraftHead";

function toHexColor(color: number) {
  return `#${color.toString(16).padStart(6, "0")}`;
}

function fromMillis(millis: number): string {
  if (millis <= 0) {
    return "0 seconds";
  }

  const days = Math.floor(millis / (1000 * 60 * 60 * 24));
  const hours = Math.floor((millis % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((millis % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((millis % (1000 * 60)) / 1000);

  const parts: string[] = [];

  if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (minutes > 0)
    parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);
  }

  return parts.join(" ");
}

function roleStyle(colors: RoleColors) {
  if (colors.primaryColor === 0) return { backgroundColor: "#c4c9ce" }; // role has no color

  if (!colors.secondaryColor) {
    // not a gradient role
    return {
      backgroundColor: toHexColor(colors.primaryColor),
    };
  } else if (!colors.tertiaryColor) {
    // regular gradient role
    return {
      background: `linear-gradient(to right, ${toHexColor(colors.primaryColor)}, ${toHexColor(colors.secondaryColor)})`,
    };
  } else {
    // holographic role
    return {
      background: `linear-gradient(to right, ${toHexColor(colors.primaryColor)}, ${toHexColor(colors.secondaryColor)}, ${toHexColor(colors.tertiaryColor)})`,
    };
  }
}

function infractionColor(infraction: CaseInstance) {
  const action = infraction.action;

  if (action === "Verbal") return "#F2FF00";
  if (action === "Warn") return "#FFD000";
  if (action === "Kick") return "#FF8400";
  if (action === "Mute") return "#FF4800";
  if (action === "Ban") return "#FF0000";
  if (action === "Unban") return "#0DFF00";
  if (action === "Unmute") return "#9DFF00";
}

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const Modlogs = ({
  infractions,
  allowedContexts,
}: {
  infractions: CaseInstance[];
  allowedContexts: ("Discord" | "Minecraft")[];
}) => {
  const [tab, setTab] = useState<"Discord" | "Minecraft">(allowedContexts[0]);

  const filteredInfractions = infractions.filter((i) => i.context === tab);

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
      <h1 className="text-2xl font-bold">Modlogs</h1>
      {allowedContexts.length > 0 && (
        <div className="flex w-full items-center gap-4 border-b border-foreground/5">
          {allowedContexts.map((value, index) => (
            <button
              key={index}
              onClick={() => setTab(value)}
              className={`flex-1 rounded-xl py-4 text-center font-bold transition-colors ${
                tab === value
                  ? "bg-foreground/15"
                  : "cursor-pointer opacity-50 hover:bg-foreground/5 hover:opacity-100"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      )}
      <div className="flex max-h-[400px] flex-col overflow-y-auto">
        {filteredInfractions.length === 0 ? (
          <div className="py-8 text-center opacity-50">
            No infractions found
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredInfractions.map((infraction, index) => (
              <div
                key={index}
                className="flex flex-col gap-1 rounded-xl p-3"
                style={{ backgroundColor: infractionColor(infraction) + "28" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase opacity-70">
                    {infraction.action}
                  </span>
                  <span className="text-xs opacity-50">
                    {new Date(infraction.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
                  <span>
                    {infraction.length && (
                      <span className="text-sm font-bold capitalize opacity-70">
                        {fromMillis(infraction.length) + " - "}
                      </span>
                    )}
                    <span className="text-sm">
                      {infraction.reason
                        ? infraction.reason
                        : "No reason given."}
                    </span>
                  </span>
                  {infraction.moderator && (
                    <Link
                      href={`/discord/members/${infraction.moderator.id}`}
                      className="flex items-center gap-2 transition-opacity hover:opacity-80 active:opacity-50"
                    >
                      <div className="size-5 overflow-hidden rounded-full">
                        <img
                          src={
                            infraction.moderator.avatar ||
                            "https://cdn.discordapp.com/embed/avatars/0.png"
                          }
                          alt=""
                        />
                      </div>
                      <span className="pt-1 opacity-80">{`@${infraction.moderator.username}`}</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function Member({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const { data } = useSWR(`/api/members/member?id=${id}`, fetcher);

  const { user, mutate } = useUser();

  const member: MemberInfo = data;

  const isCurrentUser = user?.id === member?.id;

  useEffect(() => {
    if (member) document.title = `${member.displayname} - Members - Grumbot`;
  }, [member]);

  const showModlogs = !!member?.infractions;

  const allowedContexts = Array.from(
    new Set(member?.infractions?.map((i) => i.context)),
  ).sort();

  const hasLinkedAccounts = !!(member?.javaUsername || member?.bedrockUsername);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-16">
      <BackButton />
      <div className="w-full rounded-3xl bg-background text-foreground shadow-xl/30">
        {member && (
          <>
            <div className="flex flex-col gap-6 p-8">
              <div className="flex w-full items-start justify-between gap-4">
                <div className="flex items-center gap-4 overflow-hidden">
                  <div className="size-24 shrink-0 overflow-hidden rounded-full shadow-lg md:size-32">
                    {member.avatar && (
                      <img className="size-full" src={member.avatar} alt="" />
                    )}
                  </div>
                  <div className="flex flex-col justify-center overflow-hidden">
                    <div className="overflow-hidden text-3xl font-bold text-ellipsis md:text-5xl">
                      {member.displayname || member.username}
                    </div>
                    <div className="overflow-hidden text-sm text-ellipsis opacity-70 md:text-base">{`@${member.username}`}</div>
                  </div>
                </div>
                {isCurrentUser && (
                  <Link
                    href="/logout"
                    prefetch={false}
                    onClick={async () => {
                      await mutate(null, false);
                    }}
                    className="flex h-min items-center gap-3 rounded-xl bg-red-500 px-4 py-2 font-medium text-nowrap text-white transition-opacity hover:opacity-90 active:opacity-80"
                  >
                    <Icon icon="ph:sign-out-bold" />
                    <span className="mt-1">Sign out</span>
                  </Link>
                )}
              </div>

              {member.roles && member.roles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {member.roles.map((role) => (
                    <div
                      key={role.id}
                      className="flex items-center gap-2 rounded-full bg-foreground/10 px-3 py-1 text-sm font-medium"
                    >
                      <div
                        className="size-3 rounded-full"
                        style={roleStyle(role.colors)}
                      ></div>
                      {role.icon && (
                        <img
                          src={role.icon}
                          alt={role.name}
                          className="size-4 object-contain"
                        />
                      )}
                      <span>{role.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="flex w-full flex-col gap-4 md:flex-row">
        {hasLinkedAccounts && (
          <div className="flex-1 overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
            <div className="flex flex-col gap-6 p-8">
              <h3 className="text-2xl font-bold">Minecraft Profiles</h3>
              <div className="flex flex-col gap-4">
                {member.javaUsername && member.javaId && (
                  <div className="flex items-center gap-4 rounded-2xl bg-foreground/5 p-4">
                    <MinecraftHead uuid={member.javaId} className="size-8" />
                    <div className="flex flex-col">
                      <span className="font-mono text-lg font-bold">
                        {member.javaUsername}
                      </span>
                      <span className="text-xs font-bold uppercase opacity-50">
                        Java Edition
                      </span>
                    </div>
                  </div>
                )}
                {member.bedrockUsername && (
                  <div className="flex items-center gap-4 rounded-2xl bg-foreground/5 p-4">
                    {member.bedrockId ? (
                      <MinecraftHead
                        xuid={member.bedrockId}
                        className="size-8"
                      />
                    ) : (
                      <img
                        src="/assets/steve.png"
                        alt="Bedrock"
                        className="size-8"
                      />
                    )}
                    <div className="flex flex-col">
                      <span className="font-mono text-lg font-bold">
                        {member.bedrockUsername}
                      </span>
                      <span className="text-xs font-bold uppercase opacity-50">
                        Bedrock Edition
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {showModlogs && allowedContexts && (
          <div className="flex-1">
            <Modlogs
              infractions={member.infractions!}
              allowedContexts={allowedContexts}
            />
          </div>
        )}
      </div>
    </div>
  );
}
