import { Guild, VoiceState } from "discord.js";
import db from "../models/index.js";
import type { DailyServerStatsAttributes } from "../models/dailyServerStats.js";
import { logger } from "../utils/logger.js";

const { sequelize, DailyServerStats, DailyVoiceStats, DailyCommandStats } = db;

interface ServerDelta {
  memberJoins: number;
  memberLeaves: number;
  messageEdits: number;
  messageDeletes: number;
  levelUps: number;
  vcPeakConcurrent: number;
  vcPeakAt: Date | null;
}

interface VoiceDelta {
  date: string;
  channelId: string;
  channelName: string;
  memberSeconds: number;
  peakConcurrent: number;
}

interface CommandDelta {
  date: string;
  commandName: string;
  count: number;
}

interface ActiveVoiceSession {
  channelId: string;
  channelName: string;
  lastAccountedAt: number;
}

let serverDeltas = new Map<string, ServerDelta>();
let voiceDeltas = new Map<string, VoiceDelta>();
let commandDeltas = new Map<string, CommandDelta>();

const activeVoiceSessions = new Map<string, ActiveVoiceSession>();

let trackedGuild: Guild | null = null;
let lastFlushedGuildPeak = { date: "", count: 0 };
let flushInterval: ReturnType<typeof setInterval> | null = null;
let flushInFlight: Promise<void> | null = null;

function utcDateString(timestampMs: number = Date.now()): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

function getOrCreateServerDelta(date: string): ServerDelta {
  let delta = serverDeltas.get(date);
  if (!delta) {
    delta = {
      memberJoins: 0,
      memberLeaves: 0,
      messageEdits: 0,
      messageDeletes: 0,
      levelUps: 0,
      vcPeakConcurrent: 0,
      vcPeakAt: null,
    };
    serverDeltas.set(date, delta);
  }
  return delta;
}

function getOrCreateVoiceDelta(
  date: string,
  channelId: string,
  channelName: string,
): VoiceDelta {
  const key = `${date}:${channelId}`;
  const trimmedName = channelName.slice(0, 100);
  let delta = voiceDeltas.get(key);
  if (!delta) {
    delta = {
      date,
      channelId,
      channelName: trimmedName || "Unknown",
      memberSeconds: 0,
      peakConcurrent: 0,
    };
    voiceDeltas.set(key, delta);
  } else if (trimmedName && trimmedName !== "Unknown") {
    delta.channelName = trimmedName;
  }
  return delta;
}

function getOrCreateCommandDelta(
  date: string,
  commandName: string,
): CommandDelta {
  const normalizedName = commandName.slice(0, 64);
  const key = `${date}:${normalizedName}`;
  let delta = commandDeltas.get(key);
  if (!delta) {
    delta = {
      date,
      commandName: normalizedName,
      count: 0,
    };
    commandDeltas.set(key, delta);
  }
  return delta;
}

function creditVoiceSession(session: ActiveVoiceSession, now: number) {
  const totalSeconds = Math.floor((now - session.lastAccountedAt) / 1000);
  if (totalSeconds <= 0) return;

  // Split across UTC midnight so overnight calls attribute seconds to each day accurately
  let cursor = session.lastAccountedAt;
  let remaining = totalSeconds;

  while (remaining > 0) {
    const cursorDate = new Date(cursor);
    const date = cursorDate.toISOString().slice(0, 10);
    const nextMidnight = Date.UTC(
      cursorDate.getUTCFullYear(),
      cursorDate.getUTCMonth(),
      cursorDate.getUTCDate() + 1,
    );
    const secondsUntilMidnight = Math.max(
      1,
      Math.floor((nextMidnight - cursor) / 1000),
    );
    const chunk = Math.min(remaining, secondsUntilMidnight);

    getOrCreateVoiceDelta(
      date,
      session.channelId,
      session.channelName,
    ).memberSeconds += chunk;

    cursor += chunk * 1000;
    remaining -= chunk;
  }

  session.lastAccountedAt = cursor;
}

function recordVoicePeaks(now: number) {
  if (activeVoiceSessions.size === 0) return;

  const date = utcDateString(now);
  const alreadyFlushedPeak =
    lastFlushedGuildPeak.date === date ? lastFlushedGuildPeak.count : 0;

  if (activeVoiceSessions.size > alreadyFlushedPeak) {
    const serverDelta = getOrCreateServerDelta(date);
    if (activeVoiceSessions.size > serverDelta.vcPeakConcurrent) {
      serverDelta.vcPeakConcurrent = activeVoiceSessions.size;
      serverDelta.vcPeakAt = new Date(now);
    }
  }

  const perChannel = new Map<string, { count: number; channelName: string }>();
  for (const session of activeVoiceSessions.values()) {
    const entry = perChannel.get(session.channelId);
    if (entry) {
      entry.count += 1;
      entry.channelName = session.channelName;
    } else {
      perChannel.set(session.channelId, {
        count: 1,
        channelName: session.channelName,
      });
    }
  }

  for (const [channelId, { count, channelName }] of perChannel) {
    const voiceDelta = getOrCreateVoiceDelta(date, channelId, channelName);
    if (count > voiceDelta.peakConcurrent) {
      voiceDelta.peakConcurrent = count;
    }
  }
}

function reconcileVoiceSessions(now: number) {
  if (!trackedGuild) return;

  const afkId = trackedGuild.afkChannelId;

  // Drop sessions whose leave event was missed (e.g. during a gateway disconnect) so they don't rack up phantom time
  for (const [userId, session] of activeVoiceSessions) {
    const liveState = trackedGuild.voiceStates.cache.get(userId);
    const liveChannelId =
      liveState?.channelId && liveState.channelId !== afkId
        ? liveState.channelId
        : null;

    if (!liveChannelId) {
      activeVoiceSessions.delete(userId);
      continue;
    }

    const liveName = liveState?.channel?.name?.slice(0, 100);
    if (liveChannelId !== session.channelId) {
      session.channelId = liveChannelId;
      session.channelName = liveName || "Unknown";
      session.lastAccountedAt = now;
    } else if (liveName) {
      session.channelName = liveName;
    }
  }

  for (const voiceState of trackedGuild.voiceStates.cache.values()) {
    if (!voiceState.channelId || voiceState.channelId === afkId) continue;
    if (!voiceState.member || voiceState.member.user.bot) continue;
    if (activeVoiceSessions.has(voiceState.id)) continue;

    activeVoiceSessions.set(voiceState.id, {
      channelId: voiceState.channelId,
      channelName: (voiceState.channel?.name ?? "Unknown").slice(0, 100),
      lastAccountedAt: now,
    });
  }
}

function settleActiveVoiceSessions(now: number) {
  reconcileVoiceSessions(now);
  for (const session of activeVoiceSessions.values()) {
    creditVoiceSession(session, now);
  }
  recordVoicePeaks(now);
}

function mergeServerDeltaBack(date: string, failed: ServerDelta) {
  const current = getOrCreateServerDelta(date);
  current.memberJoins += failed.memberJoins;
  current.memberLeaves += failed.memberLeaves;
  current.messageEdits += failed.messageEdits;
  current.messageDeletes += failed.messageDeletes;
  current.levelUps += failed.levelUps;

  if (failed.vcPeakConcurrent > current.vcPeakConcurrent) {
    current.vcPeakConcurrent = failed.vcPeakConcurrent;
    current.vcPeakAt = failed.vcPeakAt;
  } else if (
    failed.vcPeakConcurrent === current.vcPeakConcurrent &&
    failed.vcPeakAt &&
    (!current.vcPeakAt || failed.vcPeakAt < current.vcPeakAt)
  ) {
    current.vcPeakAt = failed.vcPeakAt;
  }
}

function mergeVoiceDeltaBack(failed: VoiceDelta) {
  const key = `${failed.date}:${failed.channelId}`;
  const existing = voiceDeltas.get(key);
  if (!existing) {
    voiceDeltas.set(key, { ...failed });
    return;
  }
  existing.memberSeconds += failed.memberSeconds;
  if (existing.channelName === "Unknown" && failed.channelName !== "Unknown") {
    existing.channelName = failed.channelName;
  }
  if (failed.peakConcurrent > existing.peakConcurrent) {
    existing.peakConcurrent = failed.peakConcurrent;
  }
}

function mergeCommandDeltaBack(failed: CommandDelta) {
  getOrCreateCommandDelta(failed.date, failed.commandName).count +=
    failed.count;
}

function hasPendingData(): boolean {
  return (
    serverDeltas.size > 0 || voiceDeltas.size > 0 || commandDeltas.size > 0
  );
}

export function recordMemberJoin() {
  getOrCreateServerDelta(utcDateString()).memberJoins += 1;
}

export function recordMemberLeave() {
  getOrCreateServerDelta(utcDateString()).memberLeaves += 1;
}

export function recordMessageEdit() {
  getOrCreateServerDelta(utcDateString()).messageEdits += 1;
}

export function recordMessageDelete() {
  getOrCreateServerDelta(utcDateString()).messageDeletes += 1;
}

export function recordLevelUp() {
  getOrCreateServerDelta(utcDateString()).levelUps += 1;
}

export function recordCommandUse(commandName: string) {
  getOrCreateCommandDelta(utcDateString(), commandName).count += 1;
}

export function seedActiveVoiceStates(guild: Guild) {
  trackedGuild = guild;
  const now = Date.now();
  reconcileVoiceSessions(now);
  recordVoicePeaks(now);
}

export function handleVoiceStateUpdate(
  oldState: VoiceState,
  newState: VoiceState,
) {
  if ((newState.member ?? oldState.member)?.user.bot) return;

  const userId = newState.id;
  const afkId = newState.guild.afkChannelId;
  const newChannelId =
    newState.channelId && newState.channelId !== afkId
      ? newState.channelId
      : null;
  const now = Date.now();
  const existing = activeVoiceSessions.get(userId);

  if (!newChannelId) {
    if (existing) {
      creditVoiceSession(existing, now);
      activeVoiceSessions.delete(userId);
    }
    return;
  }

  const channelName = (newState.channel?.name ?? "Unknown").slice(0, 100);
  if (existing && existing.channelId === newChannelId) {
    if (channelName !== "Unknown") {
      existing.channelName = channelName;
    }
    return;
  }

  if (existing) {
    creditVoiceSession(existing, now);
  }

  activeVoiceSessions.set(userId, {
    channelId: newChannelId,
    channelName,
    lastAccountedAt: now,
  });
  recordVoicePeaks(now);
}

async function doFlush() {
  settleActiveVoiceSessions(Date.now());
  if (!hasPendingData()) return;

  const pendingServer = serverDeltas;
  const pendingVoice = voiceDeltas;
  const pendingCommands = commandDeltas;
  serverDeltas = new Map();
  voiceDeltas = new Map();
  commandDeltas = new Map();

  for (const [date, delta] of pendingServer) {
    try {
      let persistedPeak = delta.vcPeakConcurrent;
      await sequelize.transaction(async (transaction) => {
        const [row, created] = await DailyServerStats.findOrCreate({
          where: { date },
          defaults: { date, ...delta },
          transaction,
        });
        persistedPeak = Math.max(row.vcPeakConcurrent, delta.vcPeakConcurrent);
        if (!created) {
          const increments: Partial<DailyServerStatsAttributes> = {};
          if (delta.memberJoins > 0) increments.memberJoins = delta.memberJoins;
          if (delta.memberLeaves > 0)
            increments.memberLeaves = delta.memberLeaves;
          if (delta.messageEdits > 0)
            increments.messageEdits = delta.messageEdits;
          if (delta.messageDeletes > 0)
            increments.messageDeletes = delta.messageDeletes;
          if (delta.levelUps > 0) increments.levelUps = delta.levelUps;

          if (Object.keys(increments).length > 0) {
            await row.increment(increments, { transaction });
          }
          if (delta.vcPeakConcurrent > row.vcPeakConcurrent) {
            await row.update(
              {
                vcPeakConcurrent: delta.vcPeakConcurrent,
                vcPeakAt: delta.vcPeakAt,
              },
              { transaction },
            );
          }
        }
      });
      if (
        date > lastFlushedGuildPeak.date ||
        (date === lastFlushedGuildPeak.date &&
          persistedPeak > lastFlushedGuildPeak.count)
      ) {
        lastFlushedGuildPeak = { date, count: persistedPeak };
      }
    } catch (err) {
      logger.error(
        `[activityStats] Failed to flush DailyServerStats for ${date}`,
        err,
      );
      mergeServerDeltaBack(date, delta);
    }
  }

  for (const delta of pendingVoice.values()) {
    try {
      await sequelize.transaction(async (transaction) => {
        const [row, created] = await DailyVoiceStats.findOrCreate({
          where: { date: delta.date, channelId: delta.channelId },
          defaults: delta,
          transaction,
        });
        if (!created) {
          if (delta.memberSeconds > 0) {
            await row.increment("memberSeconds", {
              by: delta.memberSeconds,
              transaction,
            });
          }
          const updates: { channelName?: string; peakConcurrent?: number } = {};
          if (
            delta.channelName &&
            delta.channelName !== "Unknown" &&
            delta.channelName !== row.channelName
          ) {
            updates.channelName = delta.channelName;
          }
          if (delta.peakConcurrent > row.peakConcurrent) {
            updates.peakConcurrent = delta.peakConcurrent;
          }
          if (Object.keys(updates).length > 0) {
            await row.update(updates, { transaction });
          }
        }
      });
    } catch (err) {
      logger.error(
        `[activityStats] Failed to flush DailyVoiceStats for ${delta.date}/${delta.channelId}`,
        err,
      );
      mergeVoiceDeltaBack(delta);
    }
  }

  for (const delta of pendingCommands.values()) {
    try {
      await sequelize.transaction(async (transaction) => {
        const [row, created] = await DailyCommandStats.findOrCreate({
          where: { date: delta.date, commandName: delta.commandName },
          defaults: delta,
          transaction,
        });
        if (!created && delta.count > 0) {
          await row.increment("count", { by: delta.count, transaction });
        }
      });
    } catch (err) {
      logger.error(
        `[activityStats] Failed to flush DailyCommandStats for ${delta.date}/${delta.commandName}`,
        err,
      );
      mergeCommandDeltaBack(delta);
    }
  }
}

export async function flushActivityStats(): Promise<void> {
  while (flushInFlight) {
    await flushInFlight;
    if (!hasPendingData() && activeVoiceSessions.size === 0) return;
  }

  flushInFlight = doFlush().finally(() => {
    flushInFlight = null;
  });
  await flushInFlight;
}

export function initActivityStatsFlush() {
  if (flushInterval) return;

  flushInterval = setInterval(() => {
    if (!flushInFlight) {
      void flushActivityStats();
    }
  }, 60000);
  flushInterval.unref();
}

export function stopActivityStatsFlush() {
  if (flushInterval) {
    clearInterval(flushInterval);
    flushInterval = null;
  }
}
