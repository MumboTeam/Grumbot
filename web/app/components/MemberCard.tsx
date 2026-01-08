import { MemberInfo } from "../../../src/api/routes/members";

type Props = {
  member: MemberInfo;
};

export default function MemberCard({ member }: Props) {
  return (
    <div className="flex gap-4 items-center p-4 bg-background text-foreground rounded-2xl shadow-lg">
      <div className="size-12 rounded-full overflow-hidden shrink-0">
        {member.avatar && <img src={member.avatar} alt="" />}
      </div>
      <div className="flex flex-col justify-center overflow-hidden">
        <div className="text-2xl font-bold text-ellipsis overflow-hidden text-nowrap">
          {member.displayname || member.username}
        </div>
        <div className="text-sm opacity-70">{`@${member.username}`}</div>
      </div>
    </div>
  );
}
