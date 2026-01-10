"use client";

import useSWRInfinite from "swr/infinite";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { motion } from "motion/react";
import { MemberListResponse } from "../../../../src/api/routes/members";
import MemberCard from "@/app/components/MemberCard";

const PAGE_SIZE = 100;

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const getKey = (pageIndex: number, previousPageData: MemberListResponse) => {
  if (previousPageData && previousPageData.page >= previousPageData.totalPages)
    return null; // reached the end
  return `/api/members?page=${pageIndex + 1}`; // SWR key
};

export default function Members() {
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
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Members
      </h1>

      {data && (
        <>
          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4">
            {data.map((page: MemberListResponse) => {
              return page.members.map((member, index) => {
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                  >
                    <MemberCard member={member} />
                  </motion.div>
                );
              });
            })}
            {!isReachingEnd && (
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
    </div>
  );
}
