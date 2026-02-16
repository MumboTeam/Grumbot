"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function toHash(string: string): number {
  return string.split("").reduce((hash, char) => {
    return char.charCodeAt(0) + (hash << 6) + (hash << 16) - hash;
  }, 0);
}

export function calculateHue(path?: string) {
  const hash = path ? toHash(path) : 0;
  return hash % 180;
}

export default function Background() {
  const currentRoute = usePathname();

  const backgrounds = [
    "/assets/backgrounds/flutes.png",
    "/assets/backgrounds/grid.png",
    "/assets/backgrounds/triangles.png",
  ];

  const homeBackgrounds = [
    {
      path: "/assets/backgrounds/home/background1.jpg",
      caption: "Sporkville, Spooncraft Season 1",
    },
    {
      path: "/assets/backgrounds/home/background2.jpg",
      caption: "Community Iron Farm, Spooncraft Season 1",
    },
    {
      path: "/assets/backgrounds/home/background3.jpg",
      caption: "Spawn, Spooncraft Season 2",
    },
    {
      path: "/assets/backgrounds/home/background4.jpg",
      caption: "The Oasis, Spooncraft Season 2",
    },
    {
      path: "/assets/backgrounds/home/background5.jpg",
      caption: "Sandcastle Competition, Spooncraft Season 2",
    },
    {
      path: "/assets/backgrounds/home/background6.jpg",
      caption: "Town Solar, Spooncraft Season 3",
    },
    {
      path: "/assets/backgrounds/home/background7.jpg",
      caption: "LycanX & Chips_4814's Starter Base, Spooncraft Season 3",
    },
    {
      path: "/assets/backgrounds/home/background8.jpg",
      caption: "Shopping District, Spooncraft Season 3",
    },
    {
      path: "/assets/backgrounds/home/background9.jpg",
      caption: "PvP Arena, Spooncraft Season 3",
    },
    {
      path: "/assets/backgrounds/home/background10.jpg",
      caption: "Museum, Spooncraft Season 4",
    },
    {
      path: "/assets/backgrounds/home/background11.jpg",
      caption: "Actoria, Spooncraft Season 4",
    },
    {
      path: "/assets/backgrounds/home/background12.jpg",
      caption: "Sarah's Base, Spooncraft Season 4",
    },
    {
      path: "/assets/backgrounds/home/background13.jpg",
      caption: "Spawn, Spooncraft Season 4",
    },
    {
      path: "/assets/backgrounds/home/background14.jpg",
      caption: "A preserved site of Spooncraft history, Spooncraft Season 2",
    },
    {
      path: "/assets/backgrounds/home/background15.jpg",
      caption: "Mumbolympics, Spooncraft Season 2",
    },
    {
      path: "/assets/backgrounds/home/background16.jpg",
      caption: "Spawn, Spooncraft Season 3",
    },
    {
      path: "/assets/backgrounds/home/background17.jpg",
      caption: "Cube inc, Spooncraft Season 3",
    },
    {
      path: "/assets/backgrounds/home/background18.jpg",
      caption: "The City of Endion, Spooncraft Season 3",
    },
  ];

  const [background] = useState(() => {
    return backgrounds[Math.floor(Math.random() * backgrounds.length)];
  });
  const [homeBackgroundIndex, setHomeBackgroundIndex] = useState(() => {
    return Math.floor(Math.random() * homeBackgrounds.length);
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setHomeBackgroundIndex(
        Math.floor(Math.random() * homeBackgrounds.length),
      );
    }, 10000);

    return () => clearInterval(interval);
  });

  return (
    <div className="fixed -z-50 size-full">
      <div
        style={{
          backgroundImage: `url('${background}')`,
          backgroundSize: 1000,
          backgroundRepeat: "repeat",
          filter: `hue-rotate(${calculateHue(currentRoute)}deg) brightness(${currentRoute === "/" ? "0" : "1"})`,
        }}
        className="fixed size-full transition-all duration-500"
      ></div>
      <AnimatePresence mode="popLayout">
        {currentRoute === "/" && (
          <motion.div
            key={homeBackgroundIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed flex size-full flex-col items-center justify-end"
          >
            <div
              style={{
                backgroundImage: `url(${homeBackgrounds[homeBackgroundIndex].path})`,
                backgroundPosition: "center",
                backgroundSize: "cover",
                backgroundRepeat: "no-repeat",
              }}
              className="fixed size-full brightness-50"
            />
            <div className="fixed size-full bg-white opacity-20 dark:hidden"></div>
            <div className="z-0 p-5 text-center font-sans text-lg font-medium text-white opacity-80 text-shadow-md/70 md:ml-56">
              {homeBackgrounds[homeBackgroundIndex].caption}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
