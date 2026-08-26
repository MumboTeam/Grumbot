import { Request, Response } from "express";
import { Op } from "sequelize";
import db from "../../models/index.js";
import { logger } from "../../utils/logger.js";

const { MembershipSnapshot, XpSnapshot, MessageStats, BuildShare, Member } = db;

// Rollup thresholds
// These should be the same as statsScheduler.ts
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const WEEK_DEFAULT_MS = 7 * DAY_MS;
const RAW_WINDOW = 14 * DAY_MS; // data newer than this is hourly
const DAILY_WINDOW = 6 * 30 * DAY_MS; // data newer than this (but older than RAW) is daily

// Bucket floor helpers
function floorHour(d: Date): Date {
  return new Date(Math.floor(d.getTime() / HOUR_MS) * HOUR_MS);
}
function floorDay(d: Date): Date {
  const out = new Date(d);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}
function floorWeek(d: Date): Date {
  const out = new Date(d);
  out.setUTCDate(out.getUTCDate() - out.getUTCDay());
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

function getResolution(start: Date, end: Date): "hourly" | "daily" | "weekly" {
  const rangeMs = end.getTime() - start.getTime();
  if (rangeMs <= RAW_WINDOW) return "hourly";
  if (rangeMs <= DAILY_WINDOW) return "daily";
  return "weekly";
}

function getBucketForDate(
  d: Date,
  resolution: "hourly" | "daily" | "weekly",
): Date {
  if (resolution === "weekly") return floorWeek(d);
  if (resolution === "daily") return floorDay(d);
  return floorHour(d);
}

/**
 * Generate the expected time spine for a query range with uniform resolution
 * based on the length of the window.
 *
 * Returns ISO strings so they can be directly compared against DB
 */
function generateSpine(start: Date, end: Date): string[] {
  const resolution = getResolution(start, end);
  const buckets: Date[] = [];

  let cursor: Date;
  let stepMs: number;

  if (resolution === "hourly") {
    cursor = floorHour(start);
    stepMs = HOUR_MS;
  } else if (resolution === "daily") {
    cursor = floorDay(start);
    stepMs = DAY_MS;
  } else {
    cursor = floorWeek(start);
    stepMs = 7 * DAY_MS;
  }

  while (cursor.getTime() <= end.getTime()) {
    buckets.push(new Date(cursor));
    cursor = new Date(cursor.getTime() + stepMs);
  }

  return buckets.map((d) => d.toISOString());
}

function parseRange(query: Request["query"]): { start: Date; end: Date } {
  const end = query.end ? new Date(query.end as string) : new Date();
  const start = query.start
    ? new Date(query.start as string)
    : new Date(end.getTime() - WEEK_DEFAULT_MS);
  return { start, end };
}

// This really should all be RESTful, but... it's not

// GET /api/stats/membership
export async function getMembership(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { start, end } = parseRange(req.query);

    const rows = await MembershipSnapshot.findAll({
      where: { timestamp: { [Op.gte]: start, [Op.lte]: end } },
      order: [["timestamp", "ASC"]],
      attributes: ["timestamp", "count"],
    });

    const resolution = getResolution(start, end);

    const countByBucket = new Map<string, number>();
    for (const r of rows) {
      const iso = getBucketForDate(r.timestamp, resolution).toISOString();
      countByBucket.set(iso, r.count);
    }

    const data = Array.from(countByBucket.entries()).map(
      ([timestamp, count]) => ({
        timestamp,
        count,
      }),
    );
    // I don't think this is needed, map should keep insertion order, but it was being weird ¯\_(ツ)_/¯
    data.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    res.json({
      start: start.toISOString(),
      end: end.toISOString(),
      data,
    });
  } catch (error) {
    logger.error("[stats] getMembership error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

// GET /api/stats/xp
export async function getXpSnapshots(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { start, end } = parseRange(req.query);
    const memberIdFilter = req.query.memberId as string | undefined;

    const whereClause: Record<string, unknown> = {
      timestamp: { [Op.gte]: start, [Op.lte]: end },
    };
    if (memberIdFilter) whereClause.memberId = memberIdFilter;

    const rows = await XpSnapshot.findAll({
      where: whereClause,
      order: [["timestamp", "ASC"]],
      attributes: ["memberId", "timestamp", "xp"],
    });

    const timestamps = generateSpine(start, end);
    const resolution = getResolution(start, end);

    // Group raw values by member
    const rawByMember = new Map<string, Map<string, number>>();
    for (const r of rows) {
      // Map the DB timestamp to the canonical spine bucket floor for this resolution
      const iso = getBucketForDate(r.timestamp, resolution).toISOString();
      if (!rawByMember.has(r.memberId)) rawByMember.set(r.memberId, new Map());
      rawByMember.get(r.memberId)!.set(iso, r.xp);
    }

    // Get the first known value for each member before the range starts
    const memberIds = [...rawByMember.keys()];
    if (memberIds.length > 0) {
      const priorSeeds = await XpSnapshot.findAll({
        where: {
          memberId: { [Op.in]: memberIds },
          timestamp: { [Op.lt]: start },
        },
        order: [["timestamp", "DESC"]],
        attributes: ["memberId", "xp"],
      });

      // We only want the *most recent* prior snapshot per member
      const seenSeed = new Set<string>();
      for (const seed of priorSeeds) {
        if (!seenSeed.has(seed.memberId)) {
          seenSeed.add(seed.memberId);
          const memberMap = rawByMember.get(seed.memberId)!;
          memberMap.set("__seed__", seed.xp);
        }
      }
    }

    // LOCF!! 🔥🔥
    const filledEntries: Array<{
      memberId: string;
      values: number[];
      gain: number;
    }> = [];
    for (const [memberId, valueMap] of rawByMember) {
      const seedXp = valueMap.get("__seed__") ?? null;
      let lastKnown = seedXp;
      const values = timestamps.map((ts) => {
        if (valueMap.has(ts)) lastKnown = valueMap.get(ts)!;
        return lastKnown ?? 0; // if they've never had xp, 0 is the seed
      });
      const firstValue = values[0] ?? 0;
      const lastValue = values[values.length - 1] ?? 0;
      filledEntries.push({ memberId, values, gain: lastValue - firstValue });
    }

    // Sort by XP gained over the period, highest first
    filledEntries.sort((a, b) => b.gain - a.gain);

    const members: Record<string, number[]> = {};
    const totals: Record<string, number> = {};
    for (const { memberId, values, gain } of filledEntries) {
      members[memberId] = values;
      totals[memberId] = gain;
    }

    res.json({
      start: start.toISOString(),
      end: end.toISOString(),
      timestamps,
      totals,
      members,
    });
  } catch (error) {
    logger.error("[stats] getXpSnapshots error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

// GET /api/stats/messages
export async function getMessageStats(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const { start, end } = parseRange(req.query);
    const memberIdFilter = req.query.memberId as string | undefined;

    const whereClause: Record<string, unknown> = {
      hour: { [Op.gte]: start, [Op.lte]: end },
    };
    if (memberIdFilter) whereClause.memberId = memberIdFilter;

    const rows = await MessageStats.findAll({
      where: whereClause,
      order: [["hour", "ASC"]],
      attributes: ["memberId", "hour", "count"],
    });

    const timestamps = generateSpine(start, end);
    const resolution = getResolution(start, end);

    const rawByMember = new Map<string, Map<string, number>>();
    for (const r of rows) {
      const iso = getBucketForDate(r.hour, resolution).toISOString();
      if (!rawByMember.has(r.memberId)) rawByMember.set(r.memberId, new Map());
      rawByMember
        .get(r.memberId)!
        .set(iso, (rawByMember.get(r.memberId)!.get(iso) ?? 0) + r.count);
    }

    // Per-member arrays, compute totals, sort descending
    const entries = [...rawByMember.entries()].map(([memberId, countMap]) => {
      const values = timestamps.map((ts) => countMap.get(ts) ?? 0);
      const total = values.reduce((s, v) => s + v, 0);
      return { memberId, values, total };
    });

    entries.sort((a, b) => b.total - a.total);

    const members: Record<string, number[]> = {};
    const totals: Record<string, number> = {};
    for (const { memberId, values, total } of entries) {
      members[memberId] = values;
      totals[memberId] = total;
    }

    res.json({
      start: start.toISOString(),
      end: end.toISOString(),
      ...(memberIdFilter ? { memberId: memberIdFilter } : {}),
      timestamps,
      totals,
      members,
    });
  } catch (error) {
    logger.error("[stats] getMessageStats error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

function formatMemberInfo(m: {
  id: string;
  username: string;
  displayname?: string | null;
  avatar?: string | null;
  color?: number | null;
}) {
  return {
    id: m.id,
    displayname: m.displayname || m.username,
    avatar: m.avatar || "https://cdn.discordapp.com/embed/avatars/0.png",
    color: `#${(m.color || 0x333333).toString(16).padStart(6, "0")}`,
  };
}

// GET /api/stats/build-of-the-week
export async function getBuildOfTheWeek(
  _req: Request,
  res: Response,
): Promise<void> {
  try {
    const since = new Date(Date.now() - 7 * DAY_MS);

    const build = await BuildShare.findOne({
      where: { postedAt: { [Op.gte]: since } },
      order: [["reactions", "DESC"]],
    });

    if (!build) {
      res.json(null);
      return;
    }

    const member = await Member.findByPk(build.memberId, {
      attributes: ["id", "username", "displayname", "avatar", "color"],
    });

    res.json({
      memberInfo: member ? formatMemberInfo(member) : null,
      imageUrls: build.imageUrls,
      reactions: build.reactions,
      postedAt: build.postedAt.toISOString(),
    });
  } catch (error) {
    logger.error("[stats] getBuildOfTheWeek error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

// GET /api/stats/on-a-roll
// Returns the member with the longest current consecutive-hour message streak
export async function getOnARoll(_req: Request, res: Response): Promise<void> {
  try {
    // Surely nobody is talking for 72 hours straight, right?
    const since = new Date(Date.now() - 3 * DAY_MS);
    const nowHour = floorHour(new Date());

    const rows = await MessageStats.findAll({
      where: {
        hour: { [Op.gte]: since },
        count: { [Op.gt]: 0 },
      },
      order: [["hour", "ASC"]],
      attributes: ["memberId", "hour"],
    });

    // Group hours by member
    const hoursByMember = new Map<string, number[]>();
    for (const r of rows) {
      const t = r.hour.getTime();
      if (!hoursByMember.has(r.memberId)) hoursByMember.set(r.memberId, []);
      hoursByMember.get(r.memberId)!.push(t);
    }

    const membersWithStreak: { memberId: string; streak: number }[] = [];

    for (const [memberId, hours] of hoursByMember) {
      const nowHourMs = nowHour.getTime();
      const prevHourMs = nowHourMs - HOUR_MS;

      // Streak must be current
      const lastHour = hours[hours.length - 1];
      if (lastHour !== nowHourMs && lastHour !== prevHourMs) continue;

      // Count consecutive hours going backwards from the end
      let streak = 1;
      for (let i = hours.length - 2; i >= 0; i--) {
        if (hours[i + 1] - hours[i] === HOUR_MS) {
          streak++;
        } else {
          break;
        }
      }

      membersWithStreak.push({ memberId, streak });
    }

    membersWithStreak.sort((a, b) => b.streak - a.streak);
    const top3 = membersWithStreak.slice(0, 3);

    if (top3.length === 0) {
      res.json([]);
      return;
    }

    const memberIds = top3.map((m) => m.memberId);
    const members = await Member.findAll({
      where: { id: { [Op.in]: memberIds } },
      attributes: ["id", "username", "displayname", "avatar", "color"],
    });

    const membersMap = new Map(members.map((m) => [m.id, formatMemberInfo(m)]));

    res.json(
      top3.map((m) => ({
        memberInfo: membersMap.get(m.memberId) || null,
        hours: m.streak,
      })),
    );
  } catch (error) {
    logger.error("[stats] getOnARoll error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}

// GET /api/stats/most-improved
// Compares each member's XP gain this week vs. their daily average over the
// prior 30 days. Members with fewer than 14 days of history in the baseline
// window are excluded to filter out newcomers
export async function getMostImproved(
  _req: Request,
  res: Response,
): Promise<void> {
  try {
    const now = new Date();
    const weekStart = new Date(now.getTime() - 7 * DAY_MS);
    const baselineStart = new Date(now.getTime() - 37 * DAY_MS);

    // Fetch all XP snapshots for the last 37 days
    const rows = await XpSnapshot.findAll({
      where: { timestamp: { [Op.gte]: baselineStart } },
      order: [["timestamp", "ASC"]],
      attributes: ["memberId", "timestamp", "xp"],
    });

    // Group snapshots by member
    const byMember = new Map<string, { timestamp: Date; xp: number }[]>();
    for (const r of rows) {
      if (!byMember.has(r.memberId)) byMember.set(r.memberId, []);
      byMember.get(r.memberId)!.push({ timestamp: r.timestamp, xp: r.xp });
    }

    const improvements: {
      memberId: string;
      ratio: number;
      thisWeekXp: number;
      baselineXp: number;
    }[] = [];

    for (const [memberId, snaps] of byMember) {
      const baselineSnaps = snaps.filter((s) => s.timestamp < weekStart);
      const weekSnaps = snaps.filter((s) => s.timestamp >= weekStart);

      if (baselineSnaps.length < 2 || weekSnaps.length < 2) continue;

      // Require at least 14 days spread in the baseline window
      const baselineSpreadDays =
        (baselineSnaps[baselineSnaps.length - 1].timestamp.getTime() -
          baselineSnaps[0].timestamp.getTime()) /
        DAY_MS;
      if (baselineSpreadDays < 14) continue;

      const baselineXp =
        baselineSnaps[baselineSnaps.length - 1].xp - baselineSnaps[0].xp;
      const thisWeekXp = weekSnaps[weekSnaps.length - 1].xp - weekSnaps[0].xp;

      // Skip members who didn't gain XP this week
      if (thisWeekXp <= 0) continue;

      const baselineDailyRate = baselineXp / 30;
      // Skip very inactive baselines to avoid artificially inflated ratios
      if (baselineDailyRate < 1) continue;

      const ratio = thisWeekXp / 7 / baselineDailyRate;

      improvements.push({
        memberId,
        ratio,
        thisWeekXp,
        baselineXp,
      });
    }

    improvements.sort((a, b) => b.ratio - a.ratio);
    const top3 = improvements.slice(0, 3);

    if (top3.length === 0) {
      res.json([]);
      return;
    }

    const memberIds = top3.map((m) => m.memberId);
    const members = await Member.findAll({
      where: { id: { [Op.in]: memberIds } },
      attributes: ["id", "username", "displayname", "avatar", "color"],
    });

    const membersMap = new Map(members.map((m) => [m.id, formatMemberInfo(m)]));

    res.json(
      top3.map((m) => ({
        memberInfo: membersMap.get(m.memberId) || null,
        ratio: Math.round(m.ratio * 10) / 10,
        thisWeekXp: m.thisWeekXp,
        baselineXp: m.baselineXp,
      })),
    );
  } catch (error) {
    logger.error("[stats] getMostImproved error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
}
