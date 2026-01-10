"use client";

import useSWR from "swr";
import { MemberInfo } from "../../../../../src/api/routes/members";
import MemberCard from "@/app/components/MemberCard";
import { use, useEffect } from "react";
import BackButton from "@/app/components/BackButton";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Member({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const { data, error } = useSWR(`/api/members/member?id=${id}`, fetcher);

  const member: MemberInfo = data;

  useEffect(() => {
    if (member) document.title = `${member.displayname} - Members - Grumbot`;
  }, [member]);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-16">
      <BackButton />
      <div className="w-full overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
        {member && (
          <div className="flex h-full w-full items-center gap-4 p-8">
            <div className="size-32 shrink-0 overflow-hidden rounded-full shadow-lg">
              {member.avatar && <img src={member.avatar} alt="" />}
            </div>
            <div className="flex flex-col justify-center overflow-hidden">
              <div className="overflow-hidden text-5xl font-bold text-nowrap text-ellipsis">
                {member.displayname || member.username}
              </div>
              <div className="opacity-70">{`@${member.username}`}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
