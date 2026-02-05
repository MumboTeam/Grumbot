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
    "/assets/backgrounds/home/background1.jpg",
    "/assets/backgrounds/home/background2.jpg",
    "/assets/backgrounds/home/background3.jpg",
    "/assets/backgrounds/home/background4.jpg",
    "/assets/backgrounds/home/background5.jpg",
    "/assets/backgrounds/home/background6.jpg",
    "/assets/backgrounds/home/background7.jpg",
    "/assets/backgrounds/home/background8.jpg",
    "/assets/backgrounds/home/background9.jpg",
    "/assets/backgrounds/home/background10.jpg",
    "/assets/backgrounds/home/background11.jpg",
    "/assets/backgrounds/home/background12.jpg",
    "/assets/backgrounds/home/background13.jpg",
  ];

  const [background, setBackground] = useState("");
  const [homeBackgroundIndex, setHomeBackgroundIndex] = useState(0);

  useEffect(() => {
    setBackground(backgrounds[Math.floor(Math.random() * backgrounds.length)]);
  }, []);

  useEffect(() => {
    setHomeBackgroundIndex(Math.floor(Math.random() * homeBackgrounds.length));
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setHomeBackgroundIndex((homeBackgroundIndex + 1) % homeBackgrounds.length);
    }, 5000);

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
            style={{
              backgroundImage: `url(${homeBackgrounds[homeBackgroundIndex]})`,
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              filter: "brightness(70%)"
            }}
            className="fixed size-full"
          ></motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
