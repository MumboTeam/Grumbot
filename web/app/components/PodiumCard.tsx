import Link from "next/link";
import type { LeaderboardMember } from "../../../backend/src/api/routes/leaderboard";
import XPBar from "./XPBar";

type Props = {
  color: string;
  member: LeaderboardMember;
};

export default function PodiumCard({ color, member }: Props) {
  return (
    member && (
      <Link href={`/discord/members/${member.id}`} className="z-10">
        <div
          style={{ borderColor: color }}
          className={`flex h-full w-64 flex-col items-center justify-between gap-3 rounded-2xl border-4 bg-background p-6 text-foreground shadow-xl/20 transition-transform hover:-translate-y-2 ${member.rank === 1 ? "scale-110" : ""}`}
        >
          <div className="size-24 overflow-hidden rounded-full">
            {member.avatar && <img src={member.avatar} alt="" />}
          </div>
          <div className="flex w-full flex-col items-center text-center">
            <div className="w-full overflow-hidden text-3xl font-bold text-ellipsis">
              {member.displayname || member.username}
            </div>
            <div className="opacity-60">{`@${member.username}`}</div>
          </div>
          <div
            style={{ color: color }}
            className="rank-title text-4xl font-bold"
          >
            {`#${member.rank}`}
          </div>
          <XPBar member={member} />
        </div>
      </Link>
    )
  );
}
