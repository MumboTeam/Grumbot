"use client";

import { Icon } from "@iconify/react";
import { useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "motion/react";
import * as Dialog from "@radix-ui/react-dialog";
import SearchBox from "./SearchBox";
import ErrorState from "./ErrorState";
import { fetcher } from "@/lib/fetcher";

interface ShortUrl {
  code: string;
  url: string;
  creatorId: string;
  clicks: number;
  creator?: {
    username: string;
    displayname: string;
    avatar: string;
    color: string;
  };
}

export default function UrlManager() {
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: urls,
    error: loadError,
    mutate,
    isLoading,
  } = useSWR(
    `/api/shorturls?searchQuery=${encodeURIComponent(searchQuery)}`,
    fetcher,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUrl, setEditingUrl] = useState<ShortUrl | null>(null);

  const [formData, setFormData] = useState({ code: "", url: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const handleOpenCreate = async () => {
    setEditingUrl(null);
    setFormData({ code: "", url: "" });
    setModalOpen(true);

    // suggest code
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    setFormData({ code, url: "" });
  };

  const handleOpenEdit = (url: ShortUrl) => {
    setEditingUrl(url);
    setFormData({ code: url.code, url: url.url });
    setModalOpen(true);
  };

  const handleDelete = async (code: string) => {
    if (
      !confirm(`Are you sure you want to delete the short URL: /link/${code}?`)
    )
      return;
    setDeleteError("");
    try {
      const res = await fetch(`/api/shorturls/${encodeURIComponent(code)}`, {
        method: "DELETE",
      });
      // 404 means it's already gone, so just refresh the list
      if (!res.ok && res.status !== 404) {
        throw new Error(res.status.toString());
      }
      mutate();
    } catch (e) {
      console.error(e);
      setDeleteError(`Couldn't delete /link/${code}. Please try again.`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      let res;
      if (editingUrl) {
        res = await fetch(
          `/api/shorturls/${encodeURIComponent(editingUrl.code)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: formData.url }),
          },
        );
      } else {
        res = await fetch("/api/shorturls", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save");
      }

      setModalOpen(false);
      mutate();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl font-bold">Manage Short URLs</h2>
            <p className="font-medium opacity-80">
              Create and edit shortened URLs
            </p>
          </div>

          <button
            onClick={handleOpenCreate}
            className="flex cursor-pointer items-center gap-2 rounded-xl bg-foreground px-6 py-3 font-bold text-background shadow-lg transition-all hover:opacity-90 active:opacity-80"
          >
            <Icon icon="ph:plus-bold" />
            <span className="label-align">Create New</span>
          </button>
        </div>

        <div className="mb-6">
          <SearchBox
            setSearchQuery={setSearchQuery}
            placeholders={["Search codes or URLs..."]}
          />
        </div>

        {deleteError && (
          <div
            role="alert"
            className="mb-6 rounded-lg bg-red-500/10 p-3 text-sm font-bold text-red-500"
          >
            {deleteError}
          </div>
        )}

        <div className="flex flex-col gap-4">
          {loadError && !urls ? (
            <ErrorState
              message="Couldn't load short URLs."
              onRetry={() => mutate()}
            />
          ) : isLoading ? (
            <div className="flex justify-center p-8">
              <Icon
                icon="ph:spinner-gap-bold"
                className="animate-spin text-4xl text-foreground/60"
              />
            </div>
          ) : urls?.length === 0 ? (
            <div className="p-8 text-center font-medium opacity-50">
              No URLs found.
            </div>
          ) : (
            urls?.map((url: ShortUrl) => (
              <div
                key={url.code}
                className="flex flex-col justify-between gap-4 rounded-xl bg-foreground/5 p-4 transition-all hover:bg-foreground/10 md:flex-row md:items-center"
              >
                <div className="flex flex-col gap-2 overflow-hidden">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-foreground/10 px-2 py-1 font-mono text-sm font-bold text-foreground shadow-sm">
                      /link/{url.code}
                    </span>
                    <a
                      href={url.url}
                      target="_blank"
                      rel="noreferrer"
                      className="label-align truncate font-medium text-foreground/80 transition-colors hover:text-foreground hover:underline"
                    >
                      {url.url}
                    </a>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium opacity-60">
                    <div className="flex items-center gap-1">
                      <Icon icon="ph:cursor-click-bold" />
                      <span className="label-align">{url.clicks} clicks</span>
                    </div>
                    {url.creator && (
                      <div className="flex items-center gap-1">
                        <img
                          src={url.creator.avatar}
                          alt=""
                          className="h-4 w-4 rounded-full"
                        />
                        <span className="label-align">
                          {url.creator.displayname}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEdit(url)}
                    className="rounded-lg bg-foreground/10 p-2 transition-colors hover:bg-foreground/20"
                    title="Edit"
                  >
                    <Icon icon="ph:pencil-simple-bold" width={20} />
                  </button>
                  <button
                    onClick={() => handleDelete(url.code)}
                    className="rounded-lg bg-red-500/10 p-2 text-red-500 transition-colors hover:bg-red-500/20"
                    title="Delete"
                  >
                    <Icon icon="ph:trash-bold" width={20} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Dialog.Root
        open={modalOpen}
        onOpenChange={(val) => !val && setModalOpen(false)}
      >
        <AnimatePresence>
          {modalOpen && (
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
                          {editingUrl ? "Edit Short URL" : "Create Short URL"}
                        </Dialog.Title>
                        <Dialog.Close asChild>
                          <button className="cursor-pointer rounded-lg p-2 hover:bg-foreground/10">
                            <Icon icon="ph:x-bold" />
                          </button>
                        </Dialog.Close>
                      </div>

                      <div className="flex-1 overflow-y-auto">
                        <form
                          onSubmit={handleSave}
                          className="flex flex-col gap-6 p-4"
                        >
                          {error && (
                            <div className="rounded-lg bg-red-500/10 p-3 text-sm font-bold text-red-500">
                              {error}
                            </div>
                          )}

                          <div className="flex flex-col gap-2">
                            <label className="font-bold">Short Code</label>
                            <div className="flex items-center gap-2 rounded-xl bg-foreground/5 p-3 ring-1 ring-foreground/10 transition-shadow focus-within:ring-foreground/30">
                              <span className="shrink-0 font-mono font-bold whitespace-nowrap text-foreground/50">
                                /link/
                              </span>
                              <input
                                type="text"
                                value={formData.code}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    code: e.target.value,
                                  })
                                }
                                disabled={!!editingUrl}
                                placeholder="custom-code"
                                className="w-full bg-transparent font-mono outline-none disabled:opacity-50"
                                required
                              />
                            </div>
                            {editingUrl && (
                              <span className="text-xs opacity-50">
                                The short code cannot be changed once created
                              </span>
                            )}
                          </div>

                          <div className="flex flex-col gap-2">
                            <label className="font-bold">Target URL</label>
                            <div className="flex items-center gap-2 rounded-xl bg-foreground/5 p-3 ring-1 ring-foreground/10 transition-shadow focus-within:ring-foreground/30">
                              <Icon
                                icon="ph:link-bold"
                                className="text-xl text-foreground/50"
                              />
                              <input
                                type="url"
                                value={formData.url}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    url: e.target.value,
                                  })
                                }
                                placeholder="https://example.com"
                                className="label-align w-full bg-transparent outline-none"
                                required
                              />
                            </div>
                          </div>

                          <div className="mt-2 flex justify-end gap-3">
                            <Dialog.Close asChild>
                              <button
                                type="button"
                                className="cursor-pointer rounded-xl px-5 py-2.5 font-bold transition-colors hover:bg-foreground/10"
                              >
                                <span className="label-align">Cancel</span>
                              </button>
                            </Dialog.Close>
                            <button
                              type="submit"
                              disabled={saving}
                              className="flex cursor-pointer items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 font-bold text-background transition-all hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {saving && (
                                <Icon
                                  icon="ph:spinner-gap-bold"
                                  className="animate-spin"
                                />
                              )}
                              <span className="label-align">
                                {editingUrl ? "Save Changes" : "Create URL"}
                              </span>
                            </button>
                          </div>
                        </form>
                      </div>
                    </motion.div>
                  </Dialog.Content>
                </motion.div>
              </Dialog.Overlay>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </>
  );
}
