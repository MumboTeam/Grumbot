"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Icon } from "@iconify/react";

export default function ThemeSwitch() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  // useEffect only runs on the client, so now we can safely show the UI
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <div className="relative flex items-center">
      <select
        className="appearance-none rounded-xl bg-foreground/20 px-5 py-3 pr-12 font-medium shadow transition-colors hover:bg-foreground/15 active:bg-foreground/10"
        value={theme}
        onChange={(e) => setTheme(e.target.value)}
      >
        <option value="system">System</option>
        <option value="dark">Dark</option>
        <option value="light">Light</option>
      </select>
      <div className="pointer-events-none absolute right-4">
        <Icon icon="ph:caret-down-bold" />
      </div>
    </div>
  );
}
