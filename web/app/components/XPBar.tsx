import type { LeaderboardMember } from "../../../backend/src/api/routes/leaderboard";

type Props = {
  member: LeaderboardMember;
};

function brightnessByColor(color: string) {
  const hasFullSpec = color.length == 7;
  const m = color.substring(1).match(hasFullSpec ? /(\S{2})/g : /(\S{1})/g);
  if (m) {
    const r = parseInt(m[0] + (hasFullSpec ? "" : m[0]), 16),
      g = parseInt(m[1] + (hasFullSpec ? "" : m[1]), 16),
      b = parseInt(m[2] + (hasFullSpec ? "" : m[2]), 16);
    return (r * 299 + g * 587 + b * 114) / 1000;
  }
  return 255;
}

export default function XPBar({ member }: Props) {
  return (
    <div className="flex w-full flex-col justify-center gap-1">
      <div className="flex justify-between">
        <div className="font-bold" style={{ color: member.color || "#333" }}>
          {`LEVEL ${member.level !== undefined ? member.level : "?"}`}
        </div>
        <div className="font-bold">
          <span>{member.xpProgress}</span>
          <span className="opacity-80">{` / ${member.xpNeeded} XP`}</span>
        </div>
      </div>
      <div className="flex h-6 w-full items-center overflow-hidden rounded-full bg-gray-600">
        <div
          className="flex h-full items-center"
          style={{
            width: `${member.progressPercent}%`,
            backgroundColor: member.color || "#333",
            justifyContent:
              member.progressPercent >= 15 ? "flex-end" : "flex-start",
          }}
        >
          {member.progressPercent >= 15 && (
            <div
              className="text-sm font-bold"
              style={{
                paddingRight: "6px",
                color: brightnessByColor(member.color) > 80 ? "#000" : "#fff",
              }}
            >
              {`${Math.floor(member.progressPercent)}%`}
            </div>
          )}
        </div>
        {member.progressPercent < 15 && (
          <div
            className="text-sm font-bold"
            style={{
              paddingLeft: "6px",
              color: "#ffffffee",
            }}
          >
            {`${Math.floor(member.progressPercent)}%`}
          </div>
        )}
      </div>
    </div>
  );
}
