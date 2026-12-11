import Link from "next/link";
import { useMemo } from "react";
import type { MemberInfo } from "../../../backend/src/api/routes/members";
import MinecraftHead from "./MinecraftHead";

type Props = {
  member: MemberInfo;
};

export default function PlayerCard({ member }: Props) {
  const bgColor = useMemo(
    () => member.color + "55" || "transparent",
    [member.color],
  );

  return (
    <div className="overflow-hidden rounded-2xl bg-background text-foreground shadow-lg">
      <Link
        href={`/discord/members/${member.id}`}
        className="transition-opacity hover:opacity-80 active:opacity-50"
      >
        <div
          style={{ backgroundColor: bgColor }}
          className="flex h-full w-full items-center gap-4 p-4"
        >
          <div className="size-12 shrink-0 overflow-hidden">
            <MinecraftHead
              uuid={member.javaId ?? undefined}
              xuid={member.bedrockId ?? undefined}
            />
          </div>
          <div className="flex flex-col justify-center overflow-hidden">
            <div className="truncate font-mono text-2xl font-bold">
              {member.javaId ? member.javaUsername : member.bedrockUsername}
            </div>
            <div className="truncate font-mono text-sm opacity-70">
              {member.javaId ? member.javaId : member.bedrockId}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
