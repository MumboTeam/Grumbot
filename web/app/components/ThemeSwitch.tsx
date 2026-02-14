"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import SelectMenu from "./SelectMenu";

export default function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => setMounted(true));
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <SelectMenu value={theme} onChange={(e) => setTheme(e.target.value)}>
      <option value="system">System</option>
      <option value="dark">Dark</option>
      <option value="light">Light</option>
    </SelectMenu>
  );
}
