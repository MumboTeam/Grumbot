"use client";

import useSWR from "swr";
import { MemberInfo } from "../../../../../src/api/routes/members";
import { use, useEffect } from "react";
import BackButton from "@/app/components/BackButton";
import useUser from "@/app/hooks/useUser";
import Link from "next/link";
import { Icon } from "@iconify/react";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function Member({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const { data, error } = useSWR(`/api/members/member?id=${id}`, fetcher);

  const { user, isLoading, isError } = useUser();

  const member: MemberInfo = data;

  const isCurrentUser = user?.id === member?.id;

  useEffect(() => {
    if (member) document.title = `${member.displayname} - Members - Grumbot`;
  }, [member]);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-16">
      <BackButton />
      <div className="w-full overflow-hidden rounded-3xl bg-background text-foreground shadow-xl/30">
        {member && (
          <div className="flex h-full w-full justify-between gap-4 p-8">
            <div className="flex items-center gap-4">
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
            {isCurrentUser && (
              <Link
                href="/logout"
                className="flex h-min items-center gap-3 rounded-xl bg-red-500 px-4 py-2 font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
              >
                <Icon icon="ph:sign-out-bold" />
                <span className="mt-1">Sign out</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
