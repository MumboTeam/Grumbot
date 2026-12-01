"use client";

import { Icon } from "@iconify/react";
import { AnimatePresence, motion } from "motion/react";
import * as Dialog from "@radix-ui/react-dialog";
import { useState, useMemo, useCallback } from "react";

export interface SelectionItem {
  id: string;
  name: string;
  color?: string; // For roles
  type?: number; // For channels
}

interface ItemSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  items: SelectionItem[];
  onSelect: (item: SelectionItem) => void;
  isLoading?: boolean;
}

export default function ItemSelector({
  isOpen,
  onClose,
  title,
  items,
  onSelect,
  isLoading,
}: ItemSelectorProps) {
  const [search, setSearch] = useState("");

  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return items;

    return items.filter((item) => item.name.toLowerCase().includes(query));
  }, [items, search]);

  const onDialogClose = useCallback(() => {
    setSearch("");
    onClose();
  }, [onClose]);

  const handleSelect = useCallback(
    (item: SelectionItem) => {
      onSelect(item);
      onDialogClose();
    },
    [onDialogClose, onSelect],
  );

  return (
    <Dialog.Root open={isOpen} onOpenChange={(val) => !val && onDialogClose()}>
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
              >
                <Dialog.Content asChild>
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                    className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-background text-foreground shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-foreground/10 p-4">
                      <Dialog.Title className="label-align text-xl font-bold">
                        {title}
                      </Dialog.Title>
                      <Dialog.Close asChild>
                        <button className="cursor-pointer rounded-lg p-2 hover:bg-foreground/10">
                          <Icon icon="ph:x-bold" />
                        </button>
                      </Dialog.Close>
                    </div>

                    <div className="p-4 pb-2">
                      <div className="flex items-center gap-2 rounded-xl bg-foreground/5 px-3 py-2">
                        <Icon
                          icon="ph:magnifying-glass-bold"
                          className="text-foreground/50"
                        />
                        <input
                          type="text"
                          placeholder="Search..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className="label-align w-full bg-transparent outline-none placeholder:text-foreground/50"
                          autoFocus
                        />
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2">
                      {isLoading ? (
                        <div className="flex justify-center p-8">
                          <Icon
                            icon="ph:spinner-gap-bold"
                            className="animate-spin text-3xl opacity-50"
                          />
                        </div>
                      ) : filteredItems.length === 0 ? (
                        <div className="p-8 text-center opacity-50">
                          No items found.
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {filteredItems.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => handleSelect(item)}
                              className="group flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-foreground/5"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                                {item.color ? (
                                  <div
                                    className="size-3 rounded-full border border-foreground/10"
                                    style={{ backgroundColor: item.color }}
                                  />
                                ) : (
                                  <div className="flex size-full items-center justify-center rounded-lg bg-foreground/10 group-hover:bg-foreground/20">
                                    <Icon
                                      icon={
                                        item.type !== undefined
                                          ? "ph:hash-bold"
                                          : "ph:shield-bold"
                                      }
                                      className="text-lg"
                                    />
                                  </div>
                                )}
                              </div>

                              <span className="label-align truncate font-medium text-foreground/90">
                                {item.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                </Dialog.Content>
              </motion.div>
            </Dialog.Overlay>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
