"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";

import background1 from "../../public/assets/backgrounds/home/background1.jpg";
import background2 from "../../public/assets/backgrounds/home/background2.jpg";
import background3 from "../../public/assets/backgrounds/home/background3.jpg";
import background4 from "../../public/assets/backgrounds/home/background4.jpg";
import background5 from "../../public/assets/backgrounds/home/background5.jpg";
import background6 from "../../public/assets/backgrounds/home/background6.jpg";
import background7 from "../../public/assets/backgrounds/home/background7.jpg";
import background8 from "../../public/assets/backgrounds/home/background8.jpg";
import background9 from "../../public/assets/backgrounds/home/background9.jpg";
import background10 from "../../public/assets/backgrounds/home/background10.jpg";
import background11 from "../../public/assets/backgrounds/home/background11.jpg";
import background12 from "../../public/assets/backgrounds/home/background12.jpg";
import background13 from "../../public/assets/backgrounds/home/background13.jpg";
import background14 from "../../public/assets/backgrounds/home/background14.jpg";
import background15 from "../../public/assets/backgrounds/home/background15.jpg";
import background16 from "../../public/assets/backgrounds/home/background16.jpg";
import background17 from "../../public/assets/backgrounds/home/background17.jpg";
import background18 from "../../public/assets/backgrounds/home/background18.jpg";
import background19 from "../../public/assets/backgrounds/home/background19.jpg";
import background20 from "../../public/assets/backgrounds/home/background20.jpg";
import background21 from "../../public/assets/backgrounds/home/background21.jpg";
import background22 from "../../public/assets/backgrounds/home/background22.jpg";
import background23 from "../../public/assets/backgrounds/home/background23.jpg";
import background24 from "../../public/assets/backgrounds/home/background24.jpg";
import background25 from "../../public/assets/backgrounds/home/background25.jpg";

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
      path: background1,
      caption: "Sporkville, Spooncraft Season 1",
    },
    {
      path: background2,
      caption: "Community Iron Farm, Spooncraft Season 1",
    },
    {
      path: background3,
      caption: "Spawn, Spooncraft Season 2",
    },
    {
      path: background4,
      caption: "The Oasis, Spooncraft Season 2",
    },
    {
      path: background5,
      caption: "Sandcastle Competition, Spooncraft Season 2",
    },
    {
      path: background6,
      caption: "Town Solar, Spooncraft Season 3",
    },
    {
      path: background7,
      caption: "LycanX & Chips_4814's Starter Base, Spooncraft Season 3",
    },
    {
      path: background8,
      caption: "Shopping District, Spooncraft Season 3",
    },
    {
      path: background9,
      caption: "PvP Arena, Spooncraft Season 3",
    },
    {
      path: background10,
      caption: "Museum, Spooncraft Season 4",
    },
    {
      path: background11,
      caption: "Actoria, Spooncraft Season 4",
    },
    {
      path: background12,
      caption: "Sarah's Base, Spooncraft Season 4",
    },
    {
      path: background13,
      caption: "Spawn, Spooncraft Season 4",
    },
    {
      path: background14,
      caption: "A preserved site of Spooncraft history, Spooncraft Season 2",
    },
    {
      path: background15,
      caption: "Mumbolympics, Spooncraft Season 2",
    },
    {
      path: background16,
      caption: "Spawn, Spooncraft Season 3",
    },
    {
      path: background17,
      caption: "Cube inc, Spooncraft Season 3",
    },
    {
      path: background18,
      caption: "The City of Endion, Spooncraft Season 3",
    },
    {
      path: background19,
      caption: "Museum, Spooncraft Season 5",
    },
    {
      path: background20,
      caption: "Leftherian Archipelago, Spooncraft Season 5",
    },
    {
      path: background21,
      caption: "Accleade Town & Cyris Isle, Spooncraft Season 5",
    },
    {
      path: background22,
      caption: "Astral Basin, Spooncraft Season 5",
    },
    {
      path: background23,
      caption: "SANCABANA, Spooncraft Season 5",
    },
    {
      path: background24,
      caption: "Windmill House, Spooncraft Season 5",
    },
    {
      path: background25,
      caption: "A cozy humble house, Spooncraft Season 5",
    },
  ];

  const [background] = useState(() => {
    return backgrounds[Math.floor(Math.random() * backgrounds.length)];
  });

  const [layers, setLayers] = useState(() => [
    Math.floor(Math.random() * homeBackgrounds.length),
    Math.floor(Math.random() * homeBackgrounds.length),
  ]);

  const [active, setActive] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const inactive = 1 - active;

      let next = Math.floor(Math.random() * homeBackgrounds.length);

      setLayers((layers) => {
        while (next === layers[active]) {
          next = Math.floor(Math.random() * homeBackgrounds.length);
        }

        const nextLayers = [...layers];
        nextLayers[inactive] = next;
        return nextLayers;
      });

      requestAnimationFrame(() => {
        setActive(inactive);
      });
    }, 10000);

    return () => clearInterval(interval);
  });

  return (
    <div className="fixed inset-0 -z-50">
      <div
        style={{
          backgroundImage: `url('${background}')`,
          backgroundSize: 1000,
          backgroundRepeat: "repeat",
          filter: `hue-rotate(var(--custom-bg-hue, ${calculateHue(currentRoute)}deg)) brightness(${currentRoute === "/" ? "0" : "1"})`,
        }}
        className="fixed inset-0 transition-all duration-500"
      ></div>
      <div className="fixed inset-0">
        {[0, 1].map((slot) => (
          <div
            key={slot}
            className={`absolute inset-0 flex flex-col items-center justify-end transition-opacity duration-500 ease-in-out ${
              active === slot && currentRoute === "/"
                ? "opacity-100"
                : "opacity-0"
            }`}
          >
            <Image
              key={layers[slot]}
              src={homeBackgrounds[layers[slot]].path}
              alt=""
              fill
              sizes="100vw"
              className="object-cover brightness-50"
              placeholder="blur"
            />
            <div className="fixed size-full bg-white opacity-20 dark:hidden"></div>
            <div className="z-0 p-5 text-center font-sans text-lg font-medium text-white opacity-80 text-shadow-md/70 md:ml-56">
              {homeBackgrounds[layers[slot]].caption}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
