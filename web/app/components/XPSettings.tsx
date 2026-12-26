"use client";

import { Icon } from "@iconify/react";
import useUser from "../hooks/useUser";
import { useState, useEffect, useReducer, useMemo } from "react";
import useSWR from "swr";
import ItemSelector, { SelectionItem } from "./ItemSelector";
import type {
  ServerRole,
  ServerChannel,
} from "../../../backend/src/api/routes/server";
import { AnimatePresence, motion } from "motion/react";
import { fetcher } from "@/lib/fetcher";
import ErrorState from "@/app/components/ErrorState";

interface MultiplierItem {
  id: string;
  value: number;
}

interface MultiplierState {
  global: number;
  roles: MultiplierItem[];
  channels: MultiplierItem[];
}

type MultiplierAction =
  | { type: "SET_INITIAL"; payload: MultiplierState }
  | { type: "UPDATE_GLOBAL"; value: number }
  | {
      type: "UPDATE_VALUE";
      itemType: "role" | "channel";
      id: string;
      value: number;
    }
  | {
      type: "ADD_ITEM";
      itemType: "role" | "channel";
      id: string;
      value: number;
    }
  | {
      type: "REMOVE_ITEM";
      itemType: "role" | "channel";
      id: string;
    };

const isValidMultiplier = (value: number) =>
  Number.isFinite(value) && value >= 0;

function multiplierReducer(
  state: MultiplierState,
  action: MultiplierAction,
): MultiplierState {
  switch (action.type) {
    case "SET_INITIAL": {
      return action.payload;
    }

    case "UPDATE_GLOBAL":
      return { ...state, global: action.value };

    case "UPDATE_VALUE": {
      const listName = action.itemType === "role" ? "roles" : "channels";
      return {
        ...state,
        [listName]: state[listName].map((item) =>
          item.id === action.id ? { ...item, value: action.value } : item,
        ),
      };
    }

    case "ADD_ITEM": {
      const listName = action.itemType === "role" ? "roles" : "channels";
      const exists = state[listName].some((item) => item.id === action.id);
      if (exists) return state;
      return {
        ...state,
        [listName]: [
          ...state[listName],
          { id: action.id, value: action.value },
        ],
      };
    }

    case "REMOVE_ITEM": {
      const listName = action.itemType == "role" ? "roles" : "channels";
      return {
        ...state,
        [listName]: state[listName].filter((item) => item.id != action.id),
      };
    }

    default: {
      return state;
    }
  }
}

export default function XpSettings() {
  const { user, isError: userError, mutate: mutateUser } = useUser();
  const isAdmin = user?.permissions?.includes("admin");

  const [state, dispatch] = useReducer(multiplierReducer, {
    global: 1,
    roles: [],
    channels: [],
  });

  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"role" | "channel">("role");

  // Fetch available roles/channels
  const {
    data: roles,
    error: rolesError,
    isLoading: rolesLoading,
    mutate: mutateRoles,
  } = useSWR(isAdmin ? "/api/server/roles" : null, fetcher);
  const {
    data: channels,
    error: channelsError,
    isLoading: channelsLoading,
    mutate: mutateChannels,
  } = useSWR(isAdmin ? "/api/server/channels" : null, fetcher);

  // Fetch initial settings
  const {
    data: settings,
    error: settingsError,
    mutate,
  } = useSWR(isAdmin ? "/api/settings/xp/multipliers" : null, fetcher);

  useEffect(() => {
    if (settings) {
      dispatch({
        type: "SET_INITIAL",
        payload: {
          global: settings.global ?? 1,
          roles: settings.roles ?? [],
          channels: settings.channels ?? [],
        },
      });
    }
  }, [settings]);

  const handleOpenModal = (type: "role" | "channel") => {
    setModalType(type);
    setModalOpen(true);
  };

  const handleSelect = (item: SelectionItem) => {
    dispatch({ type: "ADD_ITEM", itemType: modalType, id: item.id, value: 1 });
  };

  const isDirty = useMemo(() => {
    if (!settings) return false;

    const currentData = {
      global: state.global,
      roles: state.roles,
      channels: state.channels,
    };

    const savedData = {
      global: settings.global,
      roles: settings.roles,
      channels: settings.channels,
    };

    return JSON.stringify(currentData) !== JSON.stringify(savedData);
  }, [state, settings]);

  // Saving replaces every multiplier, and the API drops ones without a valid value
  const isValid = [state.global, ...state.roles, ...state.channels].every(
    (item) => isValidMultiplier(typeof item === "number" ? item : item.value),
  );

  const handleSave = async () => {
    if (!settings || !isValid) return;
    setSaving(true);
    setSaveStatus("idle");
    try {
      const res = await fetch("/api/settings/xp/multipliers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(state),
      });

      if (!res.ok) {
        throw new Error("Failed to save");
      }

      setSaveStatus("success");
      setTimeout(() => {
        setSaveStatus("idle");
        mutate(state, { revalidate: false });
      }, 1000);
    } catch (error) {
      console.error(error);
      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  };

  const roleMap = useMemo(() => {
    const map: Record<string, { name: string; color?: string }> = {};
    roles?.forEach((r: ServerRole) => {
      map[r.id] = r;
    });
    return map;
  }, [roles]);

  const channelMap = useMemo(() => {
    const map: Record<string, { name: string }> = {};
    channels?.forEach((c: ServerChannel) => {
      map[c.id] = c;
    });
    return map;
  }, [channels]);

  if (!settings) {
    return (
      <div className="w-full overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
        {settingsError || userError ? (
          <ErrorState
            message="Couldn't load the XP multipliers."
            onRetry={() => {
              if (userError) mutateUser();
              else mutate();
            }}
          />
        ) : (
          <div className="flex justify-center p-8">
            <Icon
              icon="ph:spinner-gap-bold"
              className="animate-spin text-4xl text-foreground/60"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="w-full overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl font-bold">XP Multipliers</h2>
            <p className="font-medium opacity-80">
              Configure how much XP users gain.
            </p>
          </div>
          <AnimatePresence>
            {isDirty && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <button
                  onClick={handleSave}
                  disabled={saving || !isValid}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 font-bold transition-all ${
                    saveStatus === "success"
                      ? "bg-emerald-500 text-white hover:bg-emerald-600"
                      : saveStatus === "error"
                        ? "bg-red-500 text-white hover:bg-red-600"
                        : "bg-foreground text-background shadow-lg hover:opacity-90 active:opacity-80"
                  } disabled:opacity-50`}
                >
                  {saving ? (
                    <Icon icon="ph:spinner-gap-bold" className="animate-spin" />
                  ) : saveStatus === "success" ? (
                    <Icon icon="ph:check-bold" />
                  ) : saveStatus === "error" ? (
                    <Icon icon="ph:warning-bold" />
                  ) : (
                    <Icon icon="ph:floppy-disk-bold" />
                  )}
                  <span className="label-align">
                    {saving
                      ? "Saving..."
                      : saveStatus === "success"
                        ? "Saved!"
                        : saveStatus === "error"
                          ? "Error!"
                          : "Save"}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!isValid && (
          <p
            role="alert"
            className="mb-6 rounded-lg bg-red-500/10 p-3 text-sm font-bold text-red-500"
          >
            Every multiplier needs a value of 0 or more before you can save.
          </p>
        )}

        {((rolesError && !roles) || (channelsError && !channels)) && (
          <ErrorState
            message="Couldn't load the server's roles and channels."
            onRetry={() => {
              mutateRoles();
              mutateChannels();
            }}
            className="mb-6 rounded-xl bg-foreground/5 p-4"
          />
        )}

        <div className="flex flex-col gap-6">
          {/* Global Multiplier */}
          <div className="flex items-center justify-between gap-4 rounded-xl bg-foreground/5 p-4">
            <div className="flex flex-col">
              <span className="text-xl font-bold">Global Multiplier</span>
              <span className="text-sm opacity-70">
                Multiplies all XP gains by this amount.
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-background p-2 px-4 shadow-inner ring-1 ring-foreground/10">
              <input
                type="number"
                min="0"
                value={Number.isNaN(state.global) ? "" : state.global}
                onChange={(e) => {
                  dispatch({
                    type: "UPDATE_GLOBAL",
                    value: parseFloat(e.target.value),
                  });
                  setSaveStatus("idle");
                }}
                className="no-spinner w-16 bg-transparent text-right font-mono text-xl font-bold outline-none"
              />
              <span className="label-align text-lg font-bold text-foreground/60">
                x
              </span>
            </div>
          </div>

          {/* Role Multipliers */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Role Multipliers</h3>
              <button
                onClick={() => handleOpenModal("role")}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-foreground/10 px-3 py-1.5 text-sm font-bold text-foreground transition-colors hover:bg-foreground/20"
              >
                <Icon icon="ph:plus-bold" />
                <span className="label-align">Add Role</span>
              </button>
            </div>

            {state.roles.length === 0 && (
              <p className="text-sm italic opacity-50">No role multipliers.</p>
            )}

            <div className="grid gap-2">
              {state.roles.map((item) => {
                const info = roleMap[item.id] || {
                  name: rolesLoading
                    ? "Loading..."
                    : `Unknown role (${item.id})`,
                  color: "#999",
                };
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-foreground/5 p-3"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div
                        className="size-3 rounded-full border border-foreground/10"
                        style={{ backgroundColor: info.color || "#999" }}
                      />
                      <span className="label-align truncate font-bold">
                        {info.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 rounded-lg bg-background p-1 px-3 shadow-inner ring-1 ring-foreground/10">
                        <input
                          type="number"
                          min="0"
                          value={Number.isNaN(item.value) ? "" : item.value}
                          onChange={(e) =>
                            dispatch({
                              type: "UPDATE_VALUE",
                              itemType: "role",
                              id: item.id,
                              value: parseFloat(e.target.value),
                            })
                          }
                          className="no-spinner w-12 bg-transparent text-right font-mono text-lg font-bold outline-none"
                        />
                        <span className="label-align font-bold text-foreground/60">
                          x
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          dispatch({
                            type: "REMOVE_ITEM",
                            itemType: "role",
                            id: item.id,
                          })
                        }
                        className="cursor-pointer text-red-500 hover:text-red-400"
                      >
                        <Icon icon="ph:trash-bold" width={20} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Channel Multipliers */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">Channel Multipliers</h3>
              <button
                onClick={() => handleOpenModal("channel")}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-foreground/10 px-3 py-1.5 text-sm font-bold text-foreground transition-colors hover:bg-foreground/20"
              >
                <Icon icon="ph:plus-bold" />
                <span className="label-align">Add Channel</span>
              </button>
            </div>

            {state.channels.length === 0 && (
              <p className="text-sm italic opacity-50">
                No channel multipliers.
              </p>
            )}

            <div className="grid gap-2">
              {state.channels.map((item) => {
                const info = channelMap[item.id] || {
                  name: channelsLoading
                    ? "Loading..."
                    : `Unknown channel (${item.id})`,
                };
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-foreground/5 p-3"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="flex h-8 w-8 min-w-8 items-center justify-center rounded-full bg-foreground/10">
                        <Icon icon="ph:hash-bold" />
                      </div>
                      <span className="label-align truncate font-bold">
                        {info.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 rounded-lg bg-background p-1 px-3 shadow-inner ring-1 ring-foreground/10">
                        <input
                          type="number"
                          min="0"
                          value={Number.isNaN(item.value) ? "" : item.value}
                          onChange={(e) =>
                            dispatch({
                              type: "UPDATE_VALUE",
                              itemType: "channel",
                              id: item.id,
                              value: parseFloat(e.target.value),
                            })
                          }
                          className="no-spinner w-12 bg-transparent text-right font-mono text-lg font-bold outline-none"
                        />
                        <span className="label-align font-bold text-foreground/60">
                          x
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          dispatch({
                            type: "REMOVE_ITEM",
                            itemType: "channel",
                            id: item.id,
                          })
                        }
                        className="cursor-pointer text-red-500 hover:text-red-400"
                      >
                        <Icon icon="ph:trash-bold" width={20} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <ItemSelector
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalType === "role" ? "Select Role" : "Select Channel"}
        items={modalType === "role" ? roles || [] : channels || []}
        isLoading={modalType === "role" ? rolesLoading : channelsLoading}
        onSelect={handleSelect}
      />
    </>
  );
}
