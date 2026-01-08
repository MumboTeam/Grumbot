"use client";

import useSWRInfinite from "swr/infinite";
import PodiumCard from "../components/PodiumCard";
import RankCard from "../components/RankCard";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { motion } from "motion/react";

export interface LeaderboardMember {
  rank: number;
  username: string;
  displayname: string;
  avatar: string;
  xp: number;
  level: number;
  xpProgress: number;
  xpNeeded: number;
  progressPercent: number;
  color: string;
}

interface LeaderboardResponse {
  page: number;
  totalPages: number;
  totalMembers: number;
  members: LeaderboardMember[];
}

const PAGE_SIZE = 100;

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const getKey = (pageIndex: number, previousPageData: LeaderboardResponse) => {
  if (previousPageData && previousPageData.page >= previousPageData.totalPages)
    return null; // reached the end
  return `/api/leaderboard?page=${pageIndex + 1}`; // SWR key
};

export default function Leaderboard() {
  const { data, error, isLoading, isValidating, mutate, size, setSize } =
    useSWRInfinite(getKey, fetcher, { revalidateFirstPage: false });

  const isReachingEnd =
    data && data[data.length - 1]?.members.length < PAGE_SIZE;

  const [loadingRef, inView, entry] = useInView();

  useEffect(() => {
    if (inView && !isValidating && !isReachingEnd) {
      setSize(size + 1);
    }
  }, [inView, isReachingEnd, isValidating, setSize, size]);

  return (
    <div className="flex flex-col items-center m-4 md:m-16 gap-3 md:gap-8">
      <h1 className="text-5xl md:text-7xl font-bold uppercase tracking-wide text-shadow-header text-shadow-black text-white">
        Leaderboard
      </h1>

      {data && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center gap-5 -mb-6 max-md:hidden"
          >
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
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-background rounded-3xl shadow-xl/30 overflow-hidden md:pt-8 pb-4 text-foreground -z-10"
          >
            {data.map((page: LeaderboardResponse, index) => {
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
            {!isReachingEnd && (
              <div
                ref={loadingRef}
                className="flex justify-center font-semibold text-xl p-5"
              >
                Loading...
              </div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
}
