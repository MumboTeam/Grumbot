import Link from "next/link";
import { useMemo } from "react";
import type { MemberInfo } from "../../../backend/src/api/routes/members";

type Props = {
  member: MemberInfo;
};

export default function MemberCard({ member }: Props) {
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
          <div className="size-12 shrink-0 overflow-hidden rounded-full">
            {member.avatar && <img src={member.avatar} alt="" />}
          </div>
          <div className="flex flex-col justify-center overflow-hidden">
            <div className="overflow-hidden text-2xl font-bold text-nowrap text-ellipsis">
              {member.displayname || member.username}
            </div>
            <div className="text-sm opacity-70">{`@${member.username}`}</div>
          </div>
        </div>
      </Link>
    </div>
  );
}
