"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";

export const PRESETS = [
  { label: "1D", days: 1 },
  { label: "1W", days: 7 },
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
] as const;

export type PresetLabel = (typeof PRESETS)[number]["label"];
export type ActiveMode = PresetLabel | "custom";

export function toDateInputValue(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function useTimeframe() {
  const [activeMode, setActiveMode] = useState<ActiveMode>("1W");
  const today = toDateInputValue(new Date());
  const oneWeekAgo = toDateInputValue(
    new Date(new Date().getTime() - 7 * 24 * 60 * 60 * 1000),
  );
  const [customStart, setCustomStart] = useState(oneWeekAgo);
  const [customEnd, setCustomEnd] = useState(today);

  const rangeParams = useMemo(() => {
    const end = new Date();
    const params = new URLSearchParams();

    if (activeMode === "custom") {
      params.set("start", new Date(customStart + "T00:00:00").toISOString());
      params.set(
        "end",
        new Date(
          Math.min(
            new Date(customEnd + "T00:00:00").getTime() + 24 * 60 * 60 * 1000,
            new Date().getTime(),
          ),
        ).toISOString(),
      );
    } else {
      const preset = PRESETS.find((p) => p.label === activeMode)!;
      params.set(
        "start",
        new Date(
          end.getTime() - preset.days * 24 * 60 * 60 * 1000,
        ).toISOString(),
      );
      params.set("end", end.toISOString());
    }

    return `?${params.toString()}`;
  }, [activeMode, customStart, customEnd]);

  return {
    activeMode,
    setActiveMode,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    rangeParams,
    today,
  };
}

/** Only commits complete, in-range dates. Anything else is reverted on blur. */
function DateInput({
  value,
  min,
  max,
  onCommit,
}: {
  value: string;
  min?: string;
  max?: string;
  onCommit: (value: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      type="date"
      value={draft ?? value}
      min={min}
      max={max}
      onChange={(e) => {
        setDraft(e.target.value);
        if (e.target.value && e.target.validity.valid) onCommit(e.target.value);
      }}
      onBlur={() => setDraft(null)}
      className="cursor-pointer rounded-xl bg-foreground/8 px-3 py-1.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-foreground/12 focus:bg-foreground/12"
    />
  );
}

export default function TimeframeSelector({
  state,
  onInteraction,
  className = "flex items-center gap-1 rounded-2xl border border-foreground/10 bg-background p-1.5 shadow-xl/30",
}: {
  state: ReturnType<typeof useTimeframe>;
  onInteraction?: () => void;
  className?: string;
}) {
  const {
    activeMode,
    setActiveMode,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    today,
  } = state;

  const customInputs = (
    <div className="mt-2 flex items-center gap-2 rounded-2xl border border-foreground/10 bg-background p-1.5 shadow-xl/30 sm:mt-0 sm:ml-2">
      <DateInput
        value={customStart}
        max={customEnd}
        onCommit={setCustomStart}
      />
      <span className="px-0.5 text-sm text-foreground/30">→</span>
      <DateInput
        value={customEnd}
        min={customStart}
        max={today}
        onCommit={setCustomEnd}
      />
    </div>
  );

  return (
    <div className="flex flex-col items-center sm:flex-row">
      <div className={className}>
        {PRESETS.map((preset) => {
          const isActive = activeMode === preset.label;
          return (
            <button
              key={preset.label}
              onClick={() => {
                onInteraction?.();
                setActiveMode(preset.label);
              }}
              className={`cursor-pointer rounded-xl px-4 py-1.5 text-sm font-semibold transition-all ${
                isActive
                  ? "bg-foreground text-background shadow"
                  : "text-foreground/50 hover:text-foreground/80"
              }`}
            >
              <span className="label-align">{preset.label}</span>
            </button>
          );
        })}

        <div className="mx-1 h-4 w-px bg-foreground/15" />

        <button
          onClick={() => {
            onInteraction?.();
            setActiveMode("custom");
          }}
          className={`cursor-pointer rounded-xl px-4 py-1.5 text-sm font-semibold transition-all ${
            activeMode === "custom"
              ? "bg-foreground text-background shadow"
              : "text-foreground/50 hover:text-foreground/80"
          }`}
        >
          <span className="label-align">Custom</span>
        </button>
      </div>

      {/* Mobile */}
      <motion.div
        initial={false}
        animate={{
          height: activeMode === "custom" ? "auto" : 0,
          opacity: activeMode === "custom" ? 1 : 0,
        }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="overflow-hidden sm:hidden"
      >
        {customInputs}
      </motion.div>

      {/* Desktop */}
      <motion.div
        initial={false}
        animate={{
          width: activeMode === "custom" ? "auto" : 0,
          opacity: activeMode === "custom" ? 1 : 0,
        }}
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="hidden overflow-hidden sm:block"
      >
        {customInputs}
      </motion.div>
    </div>
  );
}
