import { Icon } from "@iconify/react";
import { AnimatePresence, motion } from "motion/react";
import { Dispatch, SetStateAction, useEffect, useState } from "react";

type Props = {
  setSearchQuery: Dispatch<SetStateAction<string>>;
  placeholders: string[];
};

export default function SearchBox({ setSearchQuery, placeholders }: Props) {
  const [content, setContent] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((index + 1) % placeholders.length);
    }, 3000);

    return () => clearInterval(interval);
  });

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearchQuery(content);
    }, 250);

    return () => clearTimeout(timeout);
  }, [content, setSearchQuery]);

  return (
    <div className="relative flex items-center gap-2 rounded-xl border-2 border-foreground/10 bg-foreground/10 p-2 text-lg transition-all hover:bg-foreground/15 has-[input:focus]:bg-foreground/7">
      <Icon icon="ph:magnifying-glass-bold" width={16} className="mb-1" />
      <input
        type="text"
        value={content}
        className="border-0 outline-0"
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setContent(e.currentTarget.value)
        }
        onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
          if (e.key == "Enter") setSearchQuery(e.currentTarget.value);
        }}
      />
      <AnimatePresence mode="wait">
        {content === "" && placeholders.length > 0 && (
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute left-8 animate-text-gradient bg-radial-[circle_at_center] from-foreground to-foreground/50 bg-size-[200%] bg-clip-text text-transparent"
          >
            {placeholders[index]}
          </motion.div>
        )}
      </AnimatePresence>
      {content !== "" && (
        <button
          className="absolute right-3 transition-opacity hover:opacity-80 active:opacity-50"
          onClick={() => {
            setContent("");
            setSearchQuery("");
          }}
        >
          <Icon icon="ph:x" />
        </button>
      )}
    </div>
  );
}
