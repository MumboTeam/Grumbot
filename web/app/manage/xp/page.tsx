"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import XpSettings from "../../components/XpSettings";
import useUser from "../../hooks/useUser";
import { Icon } from "@iconify/react";

export default function ManageXpPage() {
  const { user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      const isAdmin = user.permissions?.includes("admin");
      if (!isAdmin) {
        router.push("/");
      }
    } else if (!isLoading && !user) {
         router.push("/login?redirect=/manage/xp");
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Icon icon="ph:spinner-gap-bold" className="animate-spin text-4xl" />
      </div>
    );
  }

  if (!user || !user.permissions?.includes("admin")) {
    return null; 
  }

  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Manage XP
      </h1>
      <XpSettings />
    </div>
  );
}
