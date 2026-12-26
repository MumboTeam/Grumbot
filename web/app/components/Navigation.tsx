"use client";

import { Icon } from "@iconify/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useMediaQuery } from "react-responsive";
import useUser from "../hooks/useUser";
import { calculateHue } from "./BackgroundClient";

export default function Navigation() {
  const currentRoute = usePathname();
  const isMobile = useMediaQuery({ query: "(max-width: 48rem)" });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useUser();

  function isActive(path: string) {
    if (path === "/") return currentRoute === "/";
    if (currentRoute === `/discord/members/${user?.id}`) return false;
    return currentRoute.startsWith(path);
  }

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => setMounted(true));
  }, []);

  if (!mounted) {
    return null;
  }

  const navItems = [
    {
      category: "",
      items: [
        {
          url: "/",
          title: "Home",
          icon: "ph:house-bold",
        },
      ],
    },
    {
      category: "Discord",
      items: [
        {
          url: "/discord/members",
          title: "Members",
          icon: "ph:users-three-bold",
        },
        {
          url: "/discord/leaderboard",
          title: "Leaderboard",
          icon: "ph:chart-bar-bold",
        },
        {
          url: "/discord/statistics",
          title: "Statistics",
          icon: "ph:chart-line-up-bold",
        },
      ],
    },
    {
      category: "Spooncraft",
      items: [
        {
          url: "/spooncraft/players",
          title: "Players",
          icon: "ph:game-controller-bold",
        },
        {
          url: "/spooncraft/map",
          title: "Map",
          icon: "ph:map-trifold-bold",
        },
        {
          url: "/spooncraft/docs",
          title: "Docs",
          icon: "ph:book-bold",
        },
        {
          url: "/spooncraft/statistics",
          title: "Statistics",
          icon: "ph:cube-bold",
        },
      ],
    },
  ];

  const manageItems = [];
  if (user?.permissions?.includes("admin")) {
    manageItems.push({
      url: "/manage/xp",
      title: "XP Multipliers",
      icon: "ph:sparkle-bold",
    });
  }
  // Keep in sync with the roles in manage/urls/layout.tsx
  if (
    user?.permissions?.some((permission) =>
      ["admin", "moderator", "spooncraft", "events"].includes(permission),
    )
  ) {
    manageItems.push({
      url: "/manage/urls",
      title: "URL Shortener",
      icon: "ph:link-bold",
    });
  }
  if (manageItems.length > 0) {
    navItems.push({
      category: "Manage",
      items: manageItems,
    });
  }

  const hue = calculateHue(currentRoute);

  return (
    <AnimatePresence mode="popLayout">
      {isMobile && !sidebarOpen ? (
        <motion.div
          key="top-bar"
          initial={{ opacity: 0, translateY: -64 }}
          animate={{ opacity: 1, translateY: 0 }}
          exit={{ opacity: 0, translateY: -64 }}
          className="fixed z-40 -mt-8 flex h-24 w-full items-center justify-between bg-background p-4 pt-12 text-foreground shadow-lg/30"
        >
          <button onClick={() => setSidebarOpen(true)}>
            <Icon icon="ph:list-bold" width={24} className="w-8" />
          </button>
          <Link
            href="/"
            className="flex flex-row items-center justify-center gap-3"
          >
            <img src="/assets/grumbot.png" className="w-8" alt="Grumbot logo" />
            <h1 className="label-align text-3xl font-bold">Grumbot</h1>
          </Link>
          <Link
            href={user ? `/discord/members/${user.id}` : "/login"}
            prefetch={false}
          >
            {user ? (
              <div className="w-8 overflow-hidden rounded-full">
                <img src={user.avatar} alt="" />
              </div>
            ) : (
              <Icon icon="ph:sign-in-bold" width={24} className="w-8" />
            )}
          </Link>
        </motion.div>
      ) : (
        <div className="fixed z-40 h-full w-56 py-10 max-md:w-full">
          <motion.div
            key="background"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed top-0 h-full w-full bg-black/70 backdrop-blur-lg md:hidden"
            onClick={() => setSidebarOpen(false)}
          ></motion.div>
          <motion.div
            key="sidebar"
            initial={{ opacity: 0, translateX: -224 }}
            animate={{ opacity: 1, translateX: 0 }}
            exit={{ opacity: 0, translateX: -224 }}
            className="relative z-10 -ml-8 flex h-full w-64 flex-col rounded-r-2xl bg-background py-2 pl-8 text-foreground shadow-xl/30"
          >
            <div className="shrink-0">
              <Link
                href="/"
                className="flex flex-row items-center justify-center gap-3 py-3"
                onClick={() => setSidebarOpen(false)}
              >
                <img
                  src="/assets/grumbot.png"
                  className="w-8"
                  alt="Grumbot logo"
                />
                <h1 className="label-align text-3xl font-bold">Grumbot</h1>
              </Link>
            </div>

            <div className="nav-scrollbar flex-1 overflow-x-visible overflow-y-auto">
              <div className="-mt-4 flex flex-col gap-2 px-2">
                {navItems.map(({ category, items }) => {
                  const content = [
                    <h2
                      key={category}
                      className="mt-4 ml-2 text-xs font-semibold text-foreground/60 uppercase"
                    >
                      {category}
                    </h2>,
                  ];

                  return content.concat(
                    items.map(({ url, title, icon }) => (
                      <Link
                        key={url}
                        href={url}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex flex-row items-center gap-3 rounded-lg border-2 p-1.5 px-3 font-medium transition-all hover:scale-[1.03] hover:shadow active:translate-y-0 active:scale-[0.98] ${isActive(url) ? "border-foreground/10 bg-lime-500/30 shadow hover:bg-lime-500/50 active:bg-lime-500/60" : "border-transparent hover:bg-foreground/20 active:bg-foreground/30"}`}
                        style={
                          isActive(url)
                            ? {
                                filter: `hue-rotate(var(--custom-bg-hue, ${hue}deg))`,
                              }
                            : {}
                        }
                      >
                        <Icon icon={icon} width={16} />
                        <span className="label-align">{title}</span>
                      </Link>
                    )),
                  );
                })}
              </div>
            </div>

            <div className="shrink-0">
              <div className="flex flex-row gap-2 px-2">
                <Link
                  href="/settings"
                  onClick={() => setSidebarOpen(false)}
                  className={`flex grow flex-row items-center gap-3 rounded-lg border-2 p-1.5 px-3 font-medium transition-all hover:scale-[1.03] hover:bg-foreground/20 hover:shadow active:translate-y-0 active:scale-[0.98] active:bg-foreground/30 ${currentRoute === "/settings" ? "border-foreground/10 bg-foreground/10 shadow" : "border-transparent"}`}
                >
                  <Icon icon="ph:gear-bold" width={16} />
                  <span className="label-align">Settings</span>
                </Link>
                <Link
                  href={user ? `/discord/members/${user.id}` : "/login"}
                  onClick={() => setSidebarOpen(false)}
                  prefetch={false}
                  className={`flex w-11 items-center justify-center rounded-lg border-2 font-medium transition-all hover:scale-[1.03] hover:bg-foreground/20 hover:shadow active:translate-y-0 active:scale-[0.98] active:bg-foreground/30 ${user && currentRoute === `/discord/members/${user.id}` ? "border-foreground/10 bg-foreground/10 shadow" : "border-transparent"}`}
                >
                  {user ? (
                    <div className="w-7 overflow-hidden rounded-full">
                      <img src={user.avatar} alt="" />
                    </div>
                  ) : (
                    <Icon icon="ph:sign-in-bold" width={16} />
                  )}
                </Link>
              </div>
              <div className="flex w-full items-center justify-center gap-2 pt-2 text-sm">
                <Link
                  href="/terms"
                  onClick={() => setSidebarOpen(false)}
                  className="opacity-80 hover:underline hover:opacity-70 active:opacity-60"
                >
                  Terms
                </Link>
                •
                <Link
                  href="/privacy"
                  onClick={() => setSidebarOpen(false)}
                  className="opacity-80 hover:underline hover:opacity-70 active:opacity-60"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
