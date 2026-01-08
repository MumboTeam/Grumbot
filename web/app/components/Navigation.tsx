"use client";

import { Icon } from "@iconify/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navigation() {
  const currentRoute = usePathname();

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
          url: "/discord/members/",
          title: "Members",
          icon: "ph:users-three-bold",
        },
        {
          url: "/discord/leaderboard/",
          title: "Leaderboard",
          icon: "ph:chart-bar-bold",
        },
        {
          url: "/discord/statistics/",
          title: "Statistics",
          icon: "ph:chart-line-up-bold",
        },
      ],
    },
    {
      category: "Spooncraft",
      items: [
        {
          url: "/spooncraft/map/",
          title: "Map",
          icon: "ph:map-trifold-bold",
        },
      ],
    },
  ];

  return (
    <div className="bg-background text-foreground rounded-r-2xl h-full backdrop-blur-2xl shadow-xl/30">
      <Link
        href="/"
        className="flex flex-row items-center justify-center gap-3 pt-3"
      >
        <img src="/assets/grumbot.png" className="w-8" alt="Grumbot logo" />
        <h1 className="font-bold text-3xl text-main-200 pt-1">Grumbot</h1>
      </Link>
      <div className="flex flex-col gap-2 mx-2">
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
                className={`flex flex-row gap-3 items-center p-2 px-3 font-medium rounded-lg hover:shadow-lg active:bg-foreground/30 active:scale-[0.98] active:translate-y-0 hover:bg-foreground/20 hover:scale-[1.03] hover:-translate-y-1 transition-all ${currentRoute === url ? "bg-foreground/10 shadow-lg" : ""}`}
              >
                <Icon icon={icon} width={16} />
                <span className="mt-1">{title}</span>
              </Link>
            )),
          );
        })}
      </div>
    </div>
  );
}
