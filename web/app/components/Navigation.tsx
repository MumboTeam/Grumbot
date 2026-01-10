"use client";

import { Icon } from "@iconify/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useMediaQuery } from "react-responsive";

export default function Navigation() {
  const currentRoute = usePathname();
  const isMobile = useMediaQuery({ query: "(max-width: 48rem)" });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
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
          url: "/spooncraft/map",
          title: "Map",
          icon: "ph:map-trifold-bold",
        },
      ],
    },
  ];

  return (
    <AnimatePresence mode="popLayout">
      {isMobile && !sidebarOpen ? (
        <motion.div
          key="top-bar"
          initial={{ opacity: 0, translateY: -64 }}
          animate={{ opacity: 1, translateY: 0 }}
          exit={{ opacity: 0, translateY: -64 }}
          className="fixed h-24 z-50 p-4 pt-12 -mt-8 w-full flex justify-between items-center bg-background text-foreground shadow-lg/30"
        >
          <button onClick={() => setSidebarOpen(true)}>
            <Icon icon="ph:list-bold" width={24} />
          </button>
          <Link
            href="/"
            className="flex flex-row items-center justify-center gap-3"
          >
            <img src="/assets/grumbot.png" className="w-8" alt="Grumbot logo" />
            <h1 className="font-bold text-3xl text-main-200 pt-2">Grumbot</h1>
          </Link>
          <Link href="/user">
            <Icon icon="ph:user-bold" width={24} />
          </Link>
        </motion.div>
      ) : (
        <div className="fixed w-56 h-full py-10 z-50 max-md:w-full">
          <motion.div
            key="background"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed top-0 w-full h-full md:hidden bg-black/70 backdrop-blur-lg"
            onClick={() => setSidebarOpen(false)}
          ></motion.div>
          <motion.div
            key="sidebar"
            initial={{ opacity: 0, translateX: -224 }}
            animate={{ opacity: 1, translateX: 0 }}
            exit={{ opacity: 0, translateX: -224 }}
            className="bg-background w-64 pl-10 -ml-8 text-foreground rounded-r-2xl h-full backdrop-blur-2xl shadow-xl/30 flex flex-col p-2"
          >
            <Link
              href="/"
              className="flex flex-row items-center justify-center gap-3 pt-3"
              onClick={() => setSidebarOpen(false)}
            >
              <img
                src="/assets/grumbot.png"
                className="w-8"
                alt="Grumbot logo"
              />
              <h1 className="font-bold text-3xl text-main-200 pt-2">Grumbot</h1>
            </Link>
            <div className="flex flex-col justify-between grow">
              <div className="flex flex-col gap-2">
                {navItems.map(({ category, items }) => {
                  const content = [
                    <h2
                      key={category}
                      className="text-xs uppercase text-foreground/60 ml-2 mt-4 font-semibold"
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
                        className={`flex flex-row gap-3 items-center p-2 px-3 font-medium rounded-lg hover:shadow-lg active:bg-foreground/30 active:scale-[0.98] active:translate-y-0 hover:bg-foreground/20 hover:scale-[1.03] hover:-translate-y-1 transition-all ${currentRoute === url ? "bg-foreground/10 shadow-lg" : ""}`}
                      >
                        <Icon icon={icon} width={16} />
                        <span className="mt-1">{title}</span>
                      </Link>
                    ))
                  );
                })}
              </div>
              <div className="flex flex-row gap-2">
                <Link
                  href="/settings"
                  onClick={() => setSidebarOpen(false)}
                  className={`flex grow flex-row gap-3 items-center p-2 px-3 font-medium rounded-lg hover:shadow-lg active:bg-foreground/30 active:scale-[0.98] active:translate-y-0 hover:bg-foreground/20 hover:scale-[1.03] hover:-translate-y-1 transition-all ${currentRoute === "/settings" ? "bg-foreground/10 shadow-lg" : ""}`}
                >
                  <Icon icon="ph:gear-bold" width={16} />
                  <span className="mt-1">Settings</span>
                </Link>
                <Link
                  href="/user"
                  onClick={() => setSidebarOpen(false)}
                  className={`flex aspect-square justify-center items-center p-2 font-medium rounded-lg hover:shadow-lg active:bg-foreground/30 active:scale-[0.98] active:translate-y-0 hover:bg-foreground/20 hover:scale-[1.03] hover:-translate-y-1 transition-all ${currentRoute === "/user" ? "bg-foreground/10 shadow-lg" : ""}`}
                >
                  <Icon icon="ph:user-bold" width={16} />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
