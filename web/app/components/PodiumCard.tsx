import Link from "next/link";
import { LeaderboardMember } from "../../../src/api/routes/leaderboard";
import XPBar from "./XPBar";

type Props = {
  color: string;
  member: LeaderboardMember;
};

export default function PodiumCard({ color, member }: Props) {
  return (
    <Link href={`/discord/members/${member.id}`} className="z-10">
      <div
        style={{ borderColor: color }}
        className={`bg-background text-foreground gap-3 rounded-2xl p-6 shadow-xl/20 w-64 flex flex-col justify-between items-center border-4 transition-transform hover:-translate-y-2 ${member.rank === 1 ? "scale-110" : ""}`}
      >
        <div className="size-24 rounded-full overflow-hidden">
          {member.avatar && <img src={member.avatar} alt="" />}
        </div>
        <div className="flex flex-col items-center text-center">
          <div className="text-3xl font-bold">
            {member.displayname || member.username}
          </div>
          <div className="opacity-60">{`@${member.username}`}</div>
        </div>
        <div style={{ color: color }} className="rank-title text-4xl font-bold">
          {`#${member.rank}`}
        </div>
        <XPBar member={member} />
      </div>
    </Link>
  );
}
