"use client";

import useSWRInfinite from "swr/infinite";
import { useInView } from "react-intersection-observer";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";
import type { MemberListResponse } from "../../../backend/src/api/routes/members";
import MemberCard from "@/app/components/MemberCard";
import SearchBox from "@/app/components/SearchBox";
import PlayerCard from "./PlayerCard";

type Props = {
  type: "discord" | "spooncraft";
};

export default function MemberList({ type }: Props) {
  const [searchQuery, setSearchQuery] = useState("");

  const getKey = (pageIndex: number, previousPageData: MemberListResponse) => {
    if (
      previousPageData &&
      previousPageData.page >= previousPageData.totalPages
    )
      return null; // reached the end
    return `/api/members${type === "spooncraft" ? "/spooncraft" : ""}?page=${pageIndex + 1}&searchQuery=${encodeURIComponent(searchQuery)}`; // SWR key
  };

  const { data, error, isValidating, mutate, size, setSize } = useSWRInfinite(
    getKey,
    fetcher,
    {
      revalidateFirstPage: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 5000,
      refreshInterval: 0,
    },
  );

  const lastPage = data?.[data.length - 1];
  const isReachingEnd = lastPage && lastPage.page >= lastPage.totalPages;

  const [loadingRef, inView] = useInView();

  useEffect(() => {
    if (inView && !isValidating && !isReachingEnd && !error) {
      setSize(size + 1);
    }
  }, [error, inView, isReachingEnd, isValidating, setSize, size]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <span className="text-2xl font-semibold">
          {data
            ? `${data[0].totalMembers} member${data[0].totalMembers !== 1 ? "s" : ""} total`
            : error
              ? "Members unavailable"
              : "Loading members..."}
        </span>
        <SearchBox
          setSearchQuery={setSearchQuery}
          placeholders={["Usernames...", "Nicknames...", "Discord IDs..."]}
        />
      </div>
      {data && (
        <>
          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4">
            {data.map((page: MemberListResponse) => {
              return page.members.map((member, index) => {
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                  >
                    {type === "discord" ? (
                      <MemberCard member={member} />
                    ) : (
                      <PlayerCard member={member} />
                    )}
                  </motion.div>
                );
              });
            })}
            {!isReachingEnd && !error && (
              <div
                ref={loadingRef}
                className="flex justify-center p-5 text-xl font-semibold"
              >
                Loading...
              </div>
            )}
          </div>
        </>
      )}
      {error && (
        <ErrorState message="Couldn't load members." onRetry={() => mutate()} />
      )}
    </div>
  );
}
