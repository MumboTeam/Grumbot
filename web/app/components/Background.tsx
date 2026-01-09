"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function toHash(string: string): number {
  return string.split("").reduce((hash, char) => {
    return char.charCodeAt(0) + (hash << 6) + (hash << 16) - hash;
  }, 0);
}

function calculateHue(path?: string) {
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
  const [background, setBackground] = useState("");

  useEffect(() => {
    setBackground(backgrounds[Math.floor(Math.random() * backgrounds.length)]);
  }, []);

  return (
    <div
      suppressHydrationWarning
      style={{
        backgroundImage: `url('${background}')`,
        backgroundSize: 1000,
        backgroundRepeat: "repeat",
        filter: `hue-rotate(${calculateHue(currentRoute)}deg)`,
      }}
      className="w-full h-full fixed -z-50 transition-all duration-500"
    ></div>
  );
}
