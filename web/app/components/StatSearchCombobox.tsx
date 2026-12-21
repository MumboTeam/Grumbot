"use client";

import { Icon } from "@iconify/react";
import { AnimatePresence, motion } from "motion/react";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import type {
  AggregatedStats,
  MinecraftStatCategory,
} from "../../../backend/src/misc_actions/extract_mc_stats";
import { translateStatKey } from "@/lib/statTranslation";

/** Match the order used in minecraft */
const CATEGORY_ORDER: MinecraftStatCategory[] = [
  "minecraft:custom",
  "minecraft:mined",
  "minecraft:broken",
  "minecraft:crafted",
  "minecraft:used",
  "minecraft:dropped",
  "minecraft:picked_up",
  "minecraft:killed",
  "minecraft:killed_by",
];

/** Category translations */
const CATEGORY_LABELS: Record<MinecraftStatCategory, string> = {
  "minecraft:custom": "Custom",
  "minecraft:mined": "Mined",
  "minecraft:broken": "Broken",
  "minecraft:crafted": "Crafted",
  "minecraft:used": "Used",
  "minecraft:dropped": "Dropped",
  "minecraft:picked_up": "Picked Up",
  "minecraft:killed": "Killed",
  "minecraft:killed_by": "Killed By",
};

export interface StatSelection {
  category: MinecraftStatCategory;
  stat: string;
}

interface Props {
  statistics: AggregatedStats | null;
  selected: StatSelection | null;
  onSelect: (selection: StatSelection | null) => void;
}

export { CATEGORY_ORDER, CATEGORY_LABELS };

export default function StatSearchCombobox({
  statistics,
  selected,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Build the flat list of all stat options, ordered by CATEGORY_ORDER
  const allOptions = useMemo<StatSelection[]>(() => {
    if (!statistics) return [];
    const result: StatSelection[] = [];
    for (const cat of CATEGORY_ORDER) {
      const entries = statistics[cat] ?? [];
      const sorted = [...entries].sort((a, b) => a.key.localeCompare(b.key));
      for (const entry of sorted) {
        result.push({
          category: cat,
          stat: entry.key,
        });
      }
    }
    return result;
  }, [statistics]);

  // Filter options by the search query
  const filteredOptions = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return allOptions;
    return allOptions.filter(
      (opt) =>
        translateStatKey(opt.stat).toLowerCase().includes(q) ||
        CATEGORY_LABELS[opt.category].toLowerCase().includes(q),
    );
  }, [allOptions, query]);

  // Group filtered options by category
  const groupedOptions = useMemo(() => {
    const groups: {
      category: MinecraftStatCategory;
      items: StatSelection[];
    }[] = [];
    for (const cat of CATEGORY_ORDER) {
      const items = filteredOptions.filter((o) => o.category === cat);
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    }
    return groups;
  }, [filteredOptions]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setIsSearching(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll the focused item into view
  useEffect(() => {
    if (isOpen) {
      const el = document.getElementById(`stat-option-${focusedIndex}`);
      if (el) el.scrollIntoView({ block: "nearest" });
    }
  }, [focusedIndex, isOpen]);

  const handleSelect = useCallback(
    (opt: StatSelection) => {
      onSelect({ category: opt.category, stat: opt.stat });
      setQuery("");
      setIsOpen(false);
      setIsSearching(false);
      inputRef.current?.blur();
    },
    [onSelect],
  );

  const handleClear = useCallback(() => {
    onSelect(null);
    setQuery("");
    setIsSearching(false);
    setIsOpen(false);
    setFocusedIndex(0);
  }, [onSelect]);

  const handleRandom = useCallback(() => {
    if (allOptions.length === 0) return;
    const idx = Math.floor(Math.random() * allOptions.length);
    handleSelect(allOptions[idx]);
  }, [allOptions, handleSelect]);

  const displayText = selected
    ? `${CATEGORY_LABELS[selected.category]} › ${translateStatKey(selected.stat)}`
    : "";

  const inputValue = isSearching ? query : selected ? displayText : "";

  const showClear = isOpen && (selected || query !== "");
  const showRandom = !isOpen || (!selected && query === "");

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Search Input */}
      <div className="relative flex items-center gap-2 rounded-xl border-2 border-foreground/10 bg-foreground/10 p-2 text-lg transition-all hover:bg-foreground/15 has-[input:focus]:bg-foreground/7">
        <Icon icon="ph:magnifying-glass-bold" width={16} className="mb-1" />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          className="w-full border-0 bg-transparent pr-8 outline-0"
          onChange={(e) => {
            setQuery(e.target.value);
            setIsSearching(true);
            setIsOpen(true);
            setFocusedIndex(0);
          }}
          onFocus={() => {
            setIsSearching(true);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (!isOpen) {
              if (
                e.key === "Enter" ||
                e.key === "ArrowDown" ||
                e.key === "ArrowUp"
              ) {
                setIsOpen(true);
                setIsSearching(true);
                e.preventDefault();
              }
              return;
            }

            if (e.key === "ArrowDown") {
              e.preventDefault();
              setFocusedIndex((i) =>
                Math.min(i + 1, filteredOptions.length - 1),
              );
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setFocusedIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (filteredOptions[focusedIndex]) {
                handleSelect(filteredOptions[focusedIndex]);
              }
            } else if (e.key === "Escape") {
              e.preventDefault();
              setIsOpen(false);
              setIsSearching(false);
            }
          }}
        />

        <AnimatePresence mode="wait">
          {!isSearching && !selected && (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.8 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute left-8 animate-text-gradient bg-radial-[circle_at_center] from-foreground to-foreground/50 bg-size-[200%] bg-clip-text text-transparent"
            >
              Search statistics...
            </motion.div>
          )}
        </AnimatePresence>

        {/* Clear button */}
        {showClear && (
          <button
            className="absolute right-3 transition-opacity hover:opacity-80 active:opacity-50"
            onClick={handleClear}
          >
            <Icon icon="ph:x" />
          </button>
        )}

        {/* Random button */}
        {showRandom && (
          <button
            className="absolute right-3 transition-opacity hover:opacity-80 active:opacity-50"
            onClick={handleRandom}
            title="Random statistic"
          >
            <Icon icon="ph:shuffle" width={20} />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-foreground/10 bg-background shadow-xl">
          {filteredOptions.length === 0 ? (
            <div className="p-4 text-center opacity-50">
              No statistics found.
            </div>
          ) : (
            groupedOptions.map((group) => (
              <div key={group.category}>
                <div className="sticky top-0 bg-background/95 px-3 py-2 text-xs font-bold tracking-wider uppercase opacity-60 backdrop-blur-sm">
                  {CATEGORY_LABELS[group.category]}
                </div>
                {group.items.map((opt) => {
                  const isActive =
                    selected?.category === opt.category &&
                    selected?.stat === opt.stat;
                  const idx = filteredOptions.indexOf(opt);
                  const isFocused = idx === focusedIndex;
                  return (
                    <button
                      id={`stat-option-${idx}`}
                      key={`${opt.category}:${opt.stat}`}
                      className={`w-full cursor-pointer px-4 py-2 text-left text-sm transition-colors hover:bg-foreground/10 ${isActive ? "bg-foreground/5 font-bold" : ""} ${isFocused ? "bg-foreground/10" : ""}`}
                      onClick={() => handleSelect(opt)}
                      onMouseEnter={() => setFocusedIndex(idx)}
                    >
                      {translateStatKey(opt.stat)}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
