import { Request, Response } from "express";
import { Op } from "sequelize";
import db from "../../models/index.js";
import { logger } from "../../utils/logger.js";

const { MembershipSnapshot, XpSnapshot, MessageStats } = db;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function parseRange(query: Request["query"]): { start: Date; end: Date } {
  const end = query.end ? new Date(query.end as string) : new Date();
  const start = query.start
    ? new Date(query.start as string)
    : new Date(end.getTime() - WEEK_MS);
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

    res.json({
      start: start.toISOString(),
      end: end.toISOString(),
      data: rows.map((r) => ({
        timestamp: r.timestamp.toISOString(),
        count: r.count,
      })),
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

    // Sorted union of timestamps
    const timestampSet = new Set<string>();
    for (const r of rows) timestampSet.add(r.timestamp.toISOString());
    const timestamps = [...timestampSet].sort();

    // Group raw values by member
    const rawByMember = new Map<string, Map<string, number>>();
    for (const r of rows) {
      const iso = r.timestamp.toISOString();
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

    const timestampSet = new Set<string>();
    for (const r of rows) timestampSet.add(r.hour.toISOString());
    const timestamps = [...timestampSet].sort();

    const rawByMember = new Map<string, Map<string, number>>();
    for (const r of rows) {
      const iso = r.hour.toISOString();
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
