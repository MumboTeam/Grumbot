import Link from "next/link";
import type { LeaderboardMember } from "../../../backend/src/api/routes/leaderboard";
import XPBar from "./XPBar";

type Props = {
  member: LeaderboardMember;
};

export default function RankCard({ member }: Props) {
  return (
    <Link
      href={`/discord/members/${member.id}`}
      className="transition-opacity hover:opacity-80 active:opacity-50"
    >
      <div className="flex flex-col items-center px-8 py-4 md:flex-row md:gap-6">
        <div className="flex w-full grow items-center gap-6 overflow-hidden">
          <div className="shrink-0 text-3xl font-bold md:w-16">{`#${member.rank}`}</div>
          <div className="size-12 shrink-0 overflow-hidden rounded-full">
            {member.avatar && <img src={member.avatar} alt="" />}
          </div>
          <div className="flex flex-col justify-center overflow-hidden">
            <div className="overflow-hidden text-2xl font-bold text-nowrap text-ellipsis">
              {member.displayname || member.username}
            </div>
            <div className="text-sm opacity-70 max-md:hidden">{`@${member.username}`}</div>
          </div>
        </div>
        <div className="w-full shrink-0 md:w-1/3">
          <XPBar member={member} />
        </div>
      </div>
    </Link>
  );
}
