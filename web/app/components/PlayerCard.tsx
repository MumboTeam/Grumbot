import Link from "next/link";
import { MemberInfo } from "../../../src/api/routes/members";
import MinecraftHead from "./MinecraftHead";

type Props = {
  member: MemberInfo;
};

export default function PlayerCard({ member }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl bg-background text-foreground shadow-lg">
      <Link
        href={`/discord/members/${member.id}`}
        className="transition-opacity hover:opacity-80 active:opacity-50"
      >
        <div
          style={{ backgroundColor: member.color + "55" || "transparent" }}
          className="flex h-full w-full items-center gap-4 p-4"
        >
          <div className="size-12 shrink-0 overflow-hidden">
            <MinecraftHead
              uuid={member.javaId ?? undefined}
              xuid={member.bedrockId ?? undefined}
            />
          </div>
          <div className="flex flex-col justify-center overflow-hidden">
            <div className="overflow-hidden font-mono text-2xl font-bold text-nowrap text-ellipsis">
              {member.javaId ? member.javaUsername : member.bedrockUsername}
            </div>
            <div className="font-mono text-sm opacity-70">
              {member.javaId ? member.javaId : member.bedrockId}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
