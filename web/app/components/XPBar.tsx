import { LeaderboardMember } from "../leaderboard/page";

type Props = {
  member: LeaderboardMember;
};

export default function XPBar({ member }: Props) {
  return (
    <div className="flex flex-col justify-center w-full gap-1">
      <div className="flex justify-between">
        <div className="font-bold" style={{ color: member.color || "#333" }}>
          {`LEVEL ${member.level !== undefined ? member.level : "?"}`}
        </div>
        <div className="font-bold">
          <span className="xp-current">{member.xpProgress}</span>
          <span className="xp-needed">{` / ${member.xpNeeded} XP`}</span>
        </div>
      </div>
      <div
        className="bg-gray-600 h-6 rounded-full w-full overflow-hidden flex items-center"
      >
        <div 
          className="h-full"
          style={{
            width: `${member.progressPercent}%`,
            backgroundColor: member.color || "#333",
          }}
        ></div>
        <div
          className="font-bold text-sm"
          style={
            member.progressPercent >= 8
              ? {
                  transform: "translate(-100%)",
                  marginLeft: "-6px",
                  color: "#000",
                }
              : {
                  marginLeft: "6px",
                  color: "#ffffffee",
                }
          }
        >
          {`${Math.round(member.progressPercent)}%`}
        </div>
      </div>
    </div>
  );
}
