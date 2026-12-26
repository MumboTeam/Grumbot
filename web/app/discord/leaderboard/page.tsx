"use client";

import useSWRInfinite from "swr/infinite";
import PodiumCard from "../../components/PodiumCard";
import RankCard from "../../components/RankCard";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { motion } from "motion/react";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";
import type { LeaderboardResponse } from "../../../../backend/src/api/routes/leaderboard";

const getKey = (pageIndex: number, previousPageData: LeaderboardResponse) => {
  if (previousPageData && previousPageData.page >= previousPageData.totalPages)
    return null; // reached the end
  return `/api/leaderboard?page=${pageIndex + 1}`; // SWR key
};

export default function Leaderboard() {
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
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Leaderboard
      </h1>

      {data && (
        <>
          <div className="-mb-6 flex justify-center gap-5 max-md:hidden">
            <PodiumCard
              color={"var(--accent-silver)"}
              member={data[0].members[1]}
            />
            <PodiumCard
              color={"var(--accent-gold)"}
              member={data[0].members[0]}
            />
            <PodiumCard
              color={"var(--accent-bronze)"}
              member={data[0].members[2]}
            />
          </div>

          <div className="w-full overflow-hidden rounded-3xl bg-background pb-4 text-foreground shadow-xl/30 md:pt-8">
            {data.map((page: LeaderboardResponse) => {
              return page.members.map((member, index) => {
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    className={`odd:bg-stripe-1 even:bg-stripe-2 ${member.rank > 3 ? "" : "md:hidden"}`}
                  >
                    <RankCard member={member} />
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
        <div className="w-full rounded-3xl bg-background text-foreground shadow-xl/30">
          <ErrorState
            message="Couldn't load the leaderboard."
            onRetry={() => mutate()}
          />
        </div>
      )}
    </div>
  );
}
