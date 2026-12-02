"use client";

import MinecraftHead from "@/app/components/MinecraftHead";
import type { MemberInfo } from "../../../../backend/src/api/routes/members";

export default function MinecraftAccounts({ member }: { member: MemberInfo }) {
  const hasLinkedAccounts = !!(member.javaUsername || member.bedrockUsername);

  if (!hasLinkedAccounts) {
    return null;
  }

  return (
    <div className="flex-[2] overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
      <div className="flex flex-col gap-6 p-8">
        <h3 className="text-2xl font-bold">Minecraft Profiles</h3>
        <div className="flex flex-col gap-4">
          {member.javaUsername && member.javaId && (
            <div className="flex items-center gap-4 rounded-2xl bg-foreground/5 p-4">
              <MinecraftHead uuid={member.javaId} className="size-8" />
              <div className="flex flex-col">
                <span className="font-mono text-lg font-bold">
                  {member.javaUsername}
                </span>
                <span className="text-xs font-bold uppercase opacity-50">
                  Java Edition
                </span>
              </div>
            </div>
          )}
          {member.bedrockUsername && (
            <div className="flex items-center gap-4 rounded-2xl bg-foreground/5 p-4">
              {member.bedrockId ? (
                <MinecraftHead xuid={member.bedrockId} className="size-8" />
              ) : (
                <img src="/assets/steve.png" alt="Bedrock" className="size-8" />
              )}
              <div className="flex flex-col">
                <span className="font-mono text-lg font-bold">
                  {member.bedrockUsername}
                </span>
                <span className="text-xs font-bold uppercase opacity-50">
                  Bedrock Edition
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
