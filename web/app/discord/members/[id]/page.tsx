"use client";

import useSWR from "swr";
import { MemberInfo as ApiMemberInfo } from "../../../../../src/api/routes/members";
import { CaseAttributes } from "../../../../../src/models/case";
import { use, useEffect, useState } from "react";
import BackButton from "@/app/components/BackButton";
import useUser from "@/app/hooks/useUser";
import Link from "next/link";
import { Icon } from "@iconify/react";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const BedrockAvatar = ({ xuid }: { xuid: string }) => {
  const { data: skinData } = useSWR(
    `https://api.geysermc.org/v2/skin/${xuid}`,
    fetcher
  );

  const textureId = skinData?.texture_id;

  return (
    <div className="relative size-8 overflow-hidden">
      <img
        src={`https://textures.minecraft.net/texture/${textureId}`}
        alt="Bedrock"
        className="absolute max-w-none [image-rendering:pixelated]"
        style={{
          width: "800%",
          left: "-100%",
          top: "-100%",
        }}
      />
    </div>
  );
};

const Modlogs = ({
  infractions,
  allowedContexts,
}: {
  infractions: CaseAttributes[];
  allowedContexts: ("Discord" | "Minecraft")[];
}) => {
  const [tab, setTab] = useState<"Discord" | "Minecraft">(allowedContexts[0]);

  useEffect(() => {
    if (!allowedContexts.includes(tab)) {
      setTab(allowedContexts[0]);
    }
  }, [allowedContexts, tab]);

  const filteredInfractions = infractions.filter((i) => i.context === tab);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
      {allowedContexts.length > 0 && (
        <div className="flex w-full items-center border-b border-black/5 dark:border-white/5">
          {allowedContexts.includes("Discord") && (
            <button
              onClick={() => setTab("Discord")}
              className={`flex-1 py-4 text-center font-bold transition-colors ${
                tab === "Discord"
                  ? "bg-black/5 dark:bg-white/5"
                  : "opacity-50 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/5"
              }`}
            >
              Discord
            </button>
          )}
          {allowedContexts.includes("Minecraft") && (
            <button
              onClick={() => setTab("Minecraft")}
              className={`flex-1 py-4 text-center font-bold transition-colors ${
                tab === "Minecraft"
                  ? "bg-black/5 dark:bg-white/5"
                  : "opacity-50 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/5"
              }`}
            >
              Minecraft
            </button>
          )}
        </div>
      )}
      <div className="flex max-h-[400px] flex-col overflow-y-auto p-4">
        {filteredInfractions.length === 0 ? (
          <div className="py-8 text-center opacity-50">No infractions found</div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredInfractions.map((infraction) => (
              <div
                key={infraction.id}
                className="flex flex-col gap-1 rounded-xl bg-black/5 p-3 dark:bg-white/5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase opacity-70">
                    {infraction.action}
                  </span>
                  <span className="text-xs opacity-50">
                    {new Date(infraction.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {infraction.reason && (
                  <span className="text-sm">{infraction.reason}</span>
                )}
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

  const { data, error } = useSWR(`/api/members/member?id=${id}`, fetcher);

  const { user, isLoading, isError, mutate } = useUser();

  const member: ApiMemberInfo = data;

  const isCurrentUser = user?.id === member?.id;

  useEffect(() => {
    if (member) document.title = `${member.displayname} - Members - Grumbot`;
  }, [member]);

  const showModlogs = !!member?.infractions;

  const allowedContexts = Array.from(
    new Set(member?.infractions?.map((i) => i.context))
  ) as ("Discord" | "Minecraft")[];

  const hasLinkedAccounts = !!(member?.javaUsername || member?.bedrockUsername);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-16">
      <BackButton />
      <div className="relative w-full overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
        {member && (
          <div className="flex flex-col gap-6 p-8">
            {isCurrentUser && (
              <Link
                href="/logout"
                onClick={async (e) => {
                  await mutate(null, false);
                }}
                className="absolute right-8 bottom-8 flex h-min items-center gap-3 rounded-xl bg-red-500 px-4 py-2 font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
              >
                <Icon icon="ph:sign-out-bold" />
                <span className="mt-1">Sign out</span>
              </Link>
            )}
            <div className="flex w-full items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="size-32 shrink-0 overflow-hidden rounded-full shadow-lg">
                  {member.avatar && <img src={member.avatar} alt="" />}
                </div>
                <div className="flex flex-col justify-center overflow-hidden">
                  <div className="overflow-hidden text-5xl font-bold text-nowrap text-ellipsis">
                    {member.displayname || member.username}
                  </div>
                  <div className="opacity-70">{`@${member.username}`}</div>
                </div>
              </div>
              {member.level !== undefined && (
                <div className="flex items-end gap-2 pr-8">
                  <span className="mb-4 text-sm font-bold uppercase opacity-50">
                    Level
                  </span>
                  <div className="text-8xl font-bold leading-none text-black dark:text-white">
                    {member.level}
                  </div>
                </div>
              )}
            </div>

            {member.roles && member.roles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {member.roles.map((role) => (
                  <div
                    key={role.id}
                    className="flex items-center gap-2 rounded-full bg-black/20 px-3 py-1 text-sm font-medium dark:bg-white/10"
                    style={{
                      color: role.color || "inherit",
                    }}
                  >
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
        )}
      </div>

      <div className="flex w-full flex-col gap-4 md:flex-row">
        {hasLinkedAccounts && (
          <div
            className={`w-full overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30 ${
              showModlogs ? "md:w-1/2" : ""
            }`}
          >
            <div className="flex flex-col gap-6 p-8">
              <h3 className="text-2xl font-bold">Minecraft Profiles</h3>
              <div className="flex flex-col gap-4">
                {member.javaUsername && (
                  <div className="flex items-center gap-4 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                    <img
                      src={
                        member.javaId
                          ? `https://mc-heads.net/avatar/${member.javaId}/64`
                          : "/assets/steve.png"
                      }
                      alt="Java"
                      className="size-8"
                    />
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
                  <div className="flex items-center gap-4 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                    {member.bedrockId ? (
                      <BedrockAvatar xuid={member.bedrockId} />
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

        {showModlogs && (
          <div className={`w-full ${hasLinkedAccounts ? "md:w-1/2" : ""}`}>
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
