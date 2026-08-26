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

// Main hourly job

async function runHourlyStats(client: Client): Promise<void> {
  logger.info("[stats] Running hourly stats job...");
  try {
    // Take fresh snapshots
    await Promise.all([snapshotMembership(client), snapshotXp()]);

    // Prune old data at midnight
    if (new Date().getUTCHours() === 0) {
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
