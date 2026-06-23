import { Client } from "discord.js";
import { Op, Model, ModelStatic } from "sequelize";
import db from "../models/index.js";
import config from "../config.js";
import { logger } from "../utils/logger.js";
import { cleanupBuildShareImages } from "./buildShareCleanup.js";

// I freaking hate this file, and appologize to me in the future

const { MembershipSnapshot, XpSnapshot, MessageStats, Member } = db;

// Retention thresholds
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const RAW_WINDOW = 14 * DAY; // keep everything for 14 days
const DAILY_WINDOW = 6 * 30 * DAY; // keep 1/day for ~6 months

// Date helpers

function getDayStart(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - day);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// Snapshot tasks

async function snapshotMembership(client: Client): Promise<void> {
  const guild = client.guilds.cache.get(config.guildId);
  if (!guild) return;

  await MembershipSnapshot.create({
    timestamp: new Date(new Date().setUTCMinutes(0, 0, 0)),
    count: guild.memberCount,
  });
  logger.debug(`[stats] Membership snapshot: ${guild.memberCount} members`);
}

async function snapshotXp(): Promise<void> {
  const members = await Member.findAll({
    where: { lastActiveAt: { [Op.gte]: new Date(Date.now() - HOUR) } },
    attributes: ["id", "xp"],
  });

  if (members.length === 0) return;

  const timestamp = new Date(new Date().setUTCMinutes(0, 0, 0));
  await XpSnapshot.bulkCreate(
    members.map((m) => ({ memberId: m.id, xp: m.xp ?? 0, timestamp })),
  );
  logger.debug(`[stats] XP snapshots written for ${members.length} members`);
}

// Rollup logic

async function rollupStateSnapshots<T extends { timestamp: Date } & Model>(
  Model: ModelStatic<T>,
  rangeStart: Date,
  rangeEnd: Date,
  getBucket: (d: Date) => Date,
  getNextBucketStart: (d: Date) => Date,
  idField?: keyof T, // this line feels wrong? but like we need it because memberId is on xp, and not membership snapshots
): Promise<void> {
  // Align our start times properly
  const start = getBucket(rangeStart);
  const end = getBucket(rangeEnd);

  const candidates = await Model.findAll({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    where: { timestamp: { [Op.gt]: start, [Op.lte]: end } } as any, // I hate typescript 😭
    order: [["timestamp", "ASC"]],
  });

  if (candidates.length === 0) return;

  const keepers = new Map<string, any>();

  for (const row of candidates) {
    const bucket = getBucket(row.timestamp);
    const key = idField
      ? `${row[idField]}-${bucket.toISOString()}`
      : bucket.toISOString();

    // We want whatever is the last value in the bucket
    keepers.set(key, {
      ...row.toJSON(),
      timestamp: getNextBucketStart(bucket), // and we set it to be the "final state" of that day (midnight of the next day)
    });
  }

  await db.sequelize.transaction(async (t) => {
    await Model.destroy({
      where: { timestamp: { [Op.gte]: start, [Op.lt]: end } } as any,
      transaction: t,
    });

    await Promise.all(
      [...keepers.values()].map((data) =>
        Model.upsert(data, { transaction: t }),
      ),
    );
  });
}

async function rollupXpSnapshots(): Promise<void> {
  // Daily rollup (14d -> 6mo): make last of day start of next day
  await rollupStateSnapshots(
    XpSnapshot,
    new Date(Date.now() - DAILY_WINDOW),
    new Date(Date.now() - RAW_WINDOW),
    getDayStart,
    (d) => new Date(d.getTime() + DAY),
    "memberId",
  );

  // Weekly rollup (>6mo): make last of week start of next week
  await rollupStateSnapshots(
    XpSnapshot,
    new Date(0),
    new Date(Date.now() - DAILY_WINDOW),
    getWeekStart,
    (d) => new Date(d.getTime() + 7 * DAY),
    "memberId",
  );

  logger.debug("[stats] XpSnapshots rollup complete");
}

async function rollupMembershipSnapshots(): Promise<void> {
  await rollupStateSnapshots(
    MembershipSnapshot,
    new Date(Date.now() - DAILY_WINDOW),
    new Date(Date.now() - RAW_WINDOW),
    getDayStart,
    (d) => new Date(d.getTime() + DAY),
  );

  await rollupStateSnapshots(
    MembershipSnapshot,
    new Date(0),
    new Date(Date.now() - DAILY_WINDOW),
    getWeekStart,
    (d) => new Date(d.getTime() + 7 * DAY),
  );

  logger.debug("[stats] MembershipSnapshots rollup complete");
}

async function rollupMessageStats(): Promise<void> {
  const now = Date.now();

  async function performRollup(
    rangeStart: Date,
    rangeEnd: Date,
    getBucket: (d: Date) => Date,
  ) {
    const start = getBucket(rangeStart);
    const end = getBucket(rangeEnd);

    const candidates = await MessageStats.findAll({
      where: { hour: { [Op.gte]: start, [Op.lt]: end } },
    });

    if (candidates.length === 0) return;

    const totals = new Map<
      string,
      { memberId: string; hour: Date; count: number }
    >();
    for (const row of candidates) {
      const bucket = getBucket(row.hour);
      const key = `${row.memberId}_${bucket.toISOString()}`;
      const existing = totals.get(key);
      if (existing) existing.count += row.count;
      else
        totals.set(key, {
          memberId: row.memberId,
          hour: bucket,
          count: row.count,
        });
    }

    await db.sequelize.transaction(async (t) => {
      await MessageStats.destroy({
        where: { hour: { [Op.gte]: start, [Op.lt]: end } },
        transaction: t,
      });
      for (const data of totals.values()) {
        await MessageStats.upsert(data, { transaction: t });
      }
    });
  }

  await performRollup(
    new Date(Date.now() - DAILY_WINDOW),
    new Date(Date.now() - RAW_WINDOW),
    getDayStart,
  );
  await performRollup(
    new Date(0),
    new Date(Date.now() - DAILY_WINDOW),
    getWeekStart,
  );

  logger.debug("[stats] MessageStats rollup complete");
}

// Main hourly job

async function runHourlyStats(client: Client): Promise<void> {
  logger.info("[stats] Running hourly stats job...");
  try {
    // Take fresh snapshots
    await Promise.all([snapshotMembership(client), snapshotXp()]);

    // Roll up and prune old data at midnight
    if (new Date().getUTCHours() === 0) {
      await rollupXpSnapshots();
      await rollupMembershipSnapshots();
      await rollupMessageStats();
      await cleanupBuildShareImages();
    }

    logger.info("[stats] Hourly stats job complete");
  } catch (error) {
    logger.error("[stats] Hourly stats job failed:", error);
  }
}

// Init

export function initStatsScheduler(client: Client): void {
  const delay = Math.ceil(Date.now() / HOUR) * HOUR - Date.now();
  logger.info(
    `[stats] Stats scheduler initialised. First run in ${Math.round(delay / 1000)}s`,
  );

  setTimeout(() => {
    runHourlyStats(client);
    setInterval(() => runHourlyStats(client), HOUR);
  }, delay);
}
