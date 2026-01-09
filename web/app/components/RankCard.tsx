import Link from "next/link";
import { LeaderboardMember } from "../../../src/api/routes/leaderboard";
import XPBar from "./XPBar";

type Props = {
  member: LeaderboardMember;
};

export default function RankCard({ member }: Props) {
  return (
    <Link
      href={`/discord/members/${member.id}`}
      className="hover:opacity-80 active:opacity-50 transition-opacity"
    >
      <div className="flex flex-col md:flex-row items-center md:gap-6 px-8 py-4">
        <div className="flex items-center gap-6 grow overflow-hidden w-full">
          <div className="text-3xl font-bold md:w-16 shrink-0">{`#${member.rank}`}</div>
          <div className="size-12 rounded-full overflow-hidden shrink-0">
            {member.avatar && <img src={member.avatar} alt="" />}
          </div>
          <div className="flex flex-col justify-center overflow-hidden">
            <div className="text-2xl font-bold text-ellipsis overflow-hidden text-nowrap">
              {member.displayname || member.username}
            </div>
            <div className="text-sm opacity-70 max-md:hidden">{`@${member.username}`}</div>
          </div>
        </div>
        <div className="w-full md:w-1/3 shrink-0">
          <XPBar member={member} />
        </div>
      </div>
    </Link>
  );
}
