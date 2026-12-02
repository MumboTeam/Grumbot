"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@iconify/react";
import useUser from "@/app/hooks/useUser";
import type { MemberInfo } from "../../../../backend/src/api/routes/members";
import { roleStyle } from "./utils";

export default function MemberHeader({ member }: { member: MemberInfo }) {
  const { user, mutate } = useUser();
  const isCurrentUser = user?.id === member.id;

  const roleElements = useMemo(() => {
    if (!member.roles || member.roles.length === 0) return null;
    return member.roles.map((role) => (
      <div
        key={role.id}
        className="flex items-center gap-2 rounded-full bg-foreground/10 px-3 py-1 text-sm font-medium"
      >
        <div
          className="size-3 rounded-full"
          style={roleStyle(role.colors)}
        ></div>
        {role.icon && (
          <img
            src={role.icon}
            alt={role.name}
            className="size-4 object-contain"
          />
        )}
        <span className="label-align">{role.name}</span>
      </div>
    ));
  }, [member.roles]);

  return (
    <div className="w-full rounded-3xl bg-background text-foreground shadow-xl/30">
      <div className="flex flex-col gap-6 p-8">
        <div className="flex w-full items-start justify-between gap-4">
          <div className="flex items-center gap-4 overflow-hidden">
            <div className="size-24 shrink-0 overflow-hidden rounded-full shadow-lg md:size-32">
              {member.avatar && (
                <img className="size-full" src={member.avatar} alt="" />
              )}
            </div>
            <div className="flex flex-col justify-center overflow-hidden">
              <div className="overflow-hidden text-3xl font-bold text-ellipsis md:text-5xl">
                {member.displayname || member.username}
              </div>
              <div className="overflow-hidden text-sm text-ellipsis opacity-70 md:text-base">{`@${member.username}`}</div>
            </div>
          </div>
          {isCurrentUser && (
            <Link
              href="/logout"
              prefetch={false}
              onClick={async () => {
                await mutate(null, false);
              }}
              className="flex h-min items-center gap-3 rounded-xl bg-red-500 px-4 py-2 font-medium text-nowrap text-white transition-opacity hover:opacity-90 active:opacity-80"
            >
              <Icon icon="ph:sign-out-bold" />
              <span className="label-align">Sign out</span>
            </Link>
          )}
        </div>

        {roleElements && (
          <div className="flex flex-wrap gap-2">
            {roleElements}
          </div>
        )}
      </div>
    </div>
  );
}
