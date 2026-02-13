import fs from "node:fs";
import path from "node:path";
import db from "../models/index.js";
import { Op } from "sequelize";

const { sequelize, Case, Member } = db;

// Input Interfaces
interface McUser {
  text: string;
}

interface McCase {
  type: string;
  time: number;
  duration: number;
  playerUUID: string;
  adminUUID: string;
  reason: string;
  playerName: string;
}

interface McModLogs {
  active: McCase[];
  history: McCase[];
}

// Helpers
const memberCache = new Map<string, string | null>();

async function resolveMember(uuid: string): Promise<string | null> {
  if (memberCache.has(uuid)) return memberCache.get(uuid)!;

  const simpleUuid = uuid.replace(/-/g, "");
  let member = await Member.findOne({
    where: { javaId: simpleUuid },
    attributes: ["id"],
  });

  if (member) {
    memberCache.set(uuid, member.id);
    return member.id;
  }

  try {
    const xuid = BigInt("0x" + uuid.replace(/-/g, "")).toString();
    member = await Member.findOne({
      where: { bedrockId: xuid },
      attributes: ["id"],
    });

    if (member) {
      memberCache.set(uuid, member.id);
      return member.id;
    }
  } catch (e) {}

  memberCache.set(uuid, null);
  return null;
}

function mapAction(
  type: string,
): "Verbal" | "Warn" | "Mute" | "Unmute" | "Kick" | "Ban" | "Unban" {
  switch (type.toLowerCase()) {
    case "warn":
      return "Warn";
    case "mute":
      return "Mute";
    case "ban":
      return "Ban";
    case "kick":
      return "Kick";
    case "unban":
      return "Unban";
    case "unmute":
      return "Unmute";
    default:
      return "Verbal";
  }
}

async function run() {
  console.log(`Starting Import...`);

  try {
    await sequelize.authenticate();
    await sequelize.sync();

    const jsonPath = path.resolve(process.cwd(), "import data/mc modlogs.json");
    console.log(`Reading file: ${jsonPath}`);
    const rawData = fs.readFileSync(jsonPath, "utf-8");
    const data: McModLogs = JSON.parse(rawData);

    const cases = [...data.history];
    console.log(`Found ${cases.length} cases to process.`);

    let addedCount = 0;
    let skippedDuplicateCount = 0;
    let skippedNoMemberCount = 0;

    for (const item of cases) {
      const memberId = await resolveMember(item.playerUUID);
      if (!memberId) {
        console.warn(
          `Skipping case: Member not found for UUID ${item.playerUUID} (${item.playerName})`,
        );
        skippedNoMemberCount++;
        continue;
      }

      // Moderator is technically nullable
      const moderatorId = await resolveMember(item.adminUUID);

      const action = mapAction(item.type);
      const length = item.duration === -1 ? undefined : item.duration * 1000;
      const createdAt = new Date(item.time * 1000);
      const reason = item.reason;

      // Duplicate Check
      const timeWindow = 5000;
      const existing = await Case.findOne({
        where: {
          memberId,
          action,
          reason,
          createdAt: {
            [Op.between]: [
              new Date(createdAt.getTime() - timeWindow),
              new Date(createdAt.getTime() + timeWindow),
            ],
          },
          context: "Minecraft",
        },
      });

      if (existing) {
        skippedDuplicateCount++;
        continue;
      }

      await Case.create({
        memberId,
        moderatorId: moderatorId || null,
        action,
        length,
        reason,
        createdAt,
        context: "Minecraft",
      });
      addedCount++;
      process.stdout.write(`\rProcessed: ${addedCount}`);
    }

    console.log("\nImport Finished.");
    console.log(`Added: ${addedCount}`);
    console.log(`Skipped (Duplicate): ${skippedDuplicateCount}`);
    console.log(`Skipped (No Member): ${skippedNoMemberCount}`);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await sequelize.close();
  }
}

run();
