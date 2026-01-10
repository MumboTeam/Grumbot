"use client";

import useSWR from "swr";
import type { MemberInfo } from "../../../src/api/routes/members";
import { useEffect } from "react";
import BackButton from "@/app/components/BackButton";
import { useRouter } from "next/navigation";

const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) {
      throw new Error(r.status.toString());
    }
    return r.json();
  });

export default function UserPage() {
  const router = useRouter();
  const { data, error, isLoading } = useSWR(`/api/members/me`, fetcher);

  const member: MemberInfo = data;

  useEffect(() => {
    if (error) {
      window.location.href = "/login";
    }
  }, [error]);

  useEffect(() => {
    if (member) document.title = `${member.displayname} - User - Grumbot`;
  }, [member]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 p-4 md:p-16">
        <BackButton />
        <div className="w-full bg-background rounded-3xl shadow-xl/30 overflow-hidden text-foreground h-32 flex items-center justify-center">
          Loading...
        </div>
      </div>
    );
  }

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
