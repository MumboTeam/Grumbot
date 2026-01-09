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
      <div className="w-full bg-background rounded-3xl shadow-xl/30 overflow-hidden text-foreground">
        {member && (
          <div className="w-full h-full flex gap-4 items-center p-8">
            <div className="size-32 shadow-lg rounded-full overflow-hidden shrink-0">
              {member.avatar && <img src={member.avatar} alt="" />}
            </div>
            <div className="flex flex-col justify-center overflow-hidden">
              <div className="text-5xl font-bold text-ellipsis overflow-hidden text-nowrap">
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
