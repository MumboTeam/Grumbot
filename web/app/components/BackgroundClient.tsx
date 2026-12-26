"use client";

import { usePathname } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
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

const SLIDE_DURATION = 10000;
const FADE_DURATION = 500; // Matches duration-500 on the layers

type Slideshow = {
  /** Indexes into homeBackgrounds. Null means nothing is loaded in that layer */
  layers: [number | null, number | null];
  active: 0 | 1;
  /** Whether the inactive layer holds the next photo, rather than the previous one */
  nextReady: boolean;
};

type SlideshowAction = {
  type: "loadFirst" | "preloadNext" | "advance";
  /** Math.random(), passed in to keep the reducer pure */
  random: number;
};

function slideshowReducer(
  state: Slideshow,
  { type, random }: SlideshowAction,
): Slideshow {
  const current = state.layers[state.active];
  const inactive = state.active === 0 ? 1 : 0;

  if (current === null) {
    const layers: Slideshow["layers"] = [...state.layers];
    layers[state.active] = Math.floor(random * homeBackgrounds.length);
    return { ...state, layers };
  }

  if (type === "loadFirst") return state;

  const layers: Slideshow["layers"] = [...state.layers];
  if (!state.nextReady) {
    // Any photo except the current one
    const offset = 1 + Math.floor(random * (homeBackgrounds.length - 1));
    layers[inactive] = (current + offset) % homeBackgrounds.length;
  }

  return type === "advance"
    ? { layers, active: inactive, nextReady: false }
    : { ...state, layers, nextReady: true };
}

/** Runs the callback once the page has loaded and the browser is idle. */
function onPageIdle(callback: () => void) {
  let idleId: number | undefined;
  let timeoutId: number | undefined;

  const schedule = () => {
    // Safari doesn't support requestIdleCallback
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(callback);
    } else {
      timeoutId = setTimeout(callback, 1000) as unknown as number;
    }
  };

  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });

  return () => {
    window.removeEventListener("load", schedule);
    if (idleId !== undefined) window.cancelIdleCallback(idleId);
    clearTimeout(timeoutId);
  };
}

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
  const isHome = currentRoute === "/";

  const backgrounds = [
    "/assets/backgrounds/flutes.png",
    "/assets/backgrounds/grid.png",
    "/assets/backgrounds/triangles.png",
  ];

  const [background] = useState(() => {
    return backgrounds[Math.floor(Math.random() * backgrounds.length)];
  });

  const [{ layers, active }, dispatch] = useReducer(
    slideshowReducer,
    isHome,
    (isHome): Slideshow => ({
      layers: [
        isHome ? Math.floor(Math.random() * homeBackgrounds.length) : null,
        null,
      ],
      active: 0,
      nextReady: false,
    }),
  );

  const currentSeen = useRef(false);

  // Keep a photo loaded on other pages, so it's there when navigating to home
  useEffect(() => {
    if (isHome) {
      currentSeen.current = true;
      dispatch({ type: "loadFirst", random: Math.random() });
      return;
    }

    if (!currentSeen.current) {
      return onPageIdle(() =>
        dispatch({ type: "loadFirst", random: Math.random() }),
      );
    }

    // Switch to a new photo for next time, once this one has faded out
    const timeout = setTimeout(() => {
      currentSeen.current = false;
      dispatch({ type: "advance", random: Math.random() });
    }, FADE_DURATION);

    return () => clearTimeout(timeout);
  }, [isHome]);

  // Cycle through photos on home, loading each one ahead of its fade
  useEffect(() => {
    if (!isHome) return;

    const preload = setTimeout(
      () => dispatch({ type: "preloadNext", random: Math.random() }),
      FADE_DURATION * 2,
    );
    const advance = setTimeout(
      () => dispatch({ type: "advance", random: Math.random() }),
      SLIDE_DURATION,
    );

    return () => {
      clearTimeout(preload);
      clearTimeout(advance);
    };
  }, [isHome, active]);

  return (
    <div className="fixed inset-0 -z-50">
      <div
        style={{
          backgroundImage: `url('${background}')`,
          backgroundSize: 1000,
          backgroundRepeat: "repeat",
          filter: `hue-rotate(var(--custom-bg-hue, ${calculateHue(currentRoute)}deg)) brightness(${isHome ? "0" : "1"})`,
        }}
        className="fixed inset-0 transition-all duration-500"
      ></div>
      <div className="fixed inset-0">
        {layers.map((layer, slot) => {
          if (layer === null) return null;
          const { path, caption } = homeBackgrounds[layer];
          return (
            <div
              key={slot}
              className={`absolute inset-0 flex flex-col items-center justify-end transition-opacity duration-500 ease-in-out ${
                active === slot && isHome ? "opacity-100" : "opacity-0"
              }`}
            >
              <Image
                key={layer}
                src={path}
                alt=""
                fill
                sizes="100vw"
                className="object-cover brightness-50"
                placeholder="blur"
              />
              <div className="fixed size-full bg-white opacity-20 dark:hidden"></div>
              <div className="z-0 p-5 text-center font-sans text-lg font-medium text-white opacity-80 text-shadow-md/70 md:ml-56">
                {caption}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
