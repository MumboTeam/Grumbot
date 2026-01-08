import { LeaderboardMember } from "../leaderboard/page";
import XPBar from "./XPBar";

type Props = {
  member: LeaderboardMember;
};

export default function RankCard({ member }: Props) {
  return (
    <div className="flex items-center gap-6 px-8 h-20 even:bg-stripe-1 odd:bg-stripe-2">
      <div className="text-3xl font-bold w-16">{`#${member.rank}`}</div>
      <div className="size-12 rounded-full overflow-hidden shrink-0">
        {member.avatar && (
          <img src={member.avatar} alt="" />
        )}
      </div>
      <div className="flex flex-col justify-center grow overflow-hidden">
        <div className="text-2xl font-bold text-ellipsis overflow-hidden text-nowrap">{member.displayname || member.username}</div>
        <div className="text-sm opacity-70">{`@${member.username}`}</div>
      </div>
      <div className="w-1/3 shrink-0">
        <XPBar member={member} />
      </div>
    </div>
  );
}
