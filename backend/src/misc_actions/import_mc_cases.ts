import fs from "node:fs";
import path from "node:path";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import db from "../models/index.js";
import { Op } from "sequelize";
import { ROOT_DIR } from "../utils/paths.js";

const { sequelize, Case, Member } = db;

// Input Interfaces
interface McCase {
  type: string;
  time: number;
  duration: number;
  playerUUID: string;
  adminUUID: string;
  adminDisplayName?: string | MinecraftTextComponent;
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
  } catch {
    /* ignore */
  }

  memberCache.set(uuid, null);
  return null;
}

function mapAction(
  type: string,
): "verbal" | "warn" | "mute" | "unmute" | "kick" | "ban" | "unban" {
  switch (type.toLowerCase()) {
    case "warn":
      return "warn";
    case "mute":
      return "mute";
    case "ban":
      return "ban";
    case "kick":
      return "kick";
    case "unban":
      return "unban";
    case "unmute":
      return "unmute";
    default:
      return "verbal";
  }
}

function getSource(
  displayName: string | MinecraftTextComponent | undefined,
  uuid: string,
): string {
  if (
    !uuid ||
    uuid === "00000000-0000-0000-0000-000000000000" ||
    uuid === "console"
  ) {
    return "Server";
  }
  if (typeof displayName === "string") {
    let clean = displayName
      .replace(/§[0-9a-fk-or]/gi, "")
      .replace(/[0-9a-fk-or]/gi, "");
    clean = clean.replace(/\[.*?\]\s*/g, "").trim();
    return clean || uuid;
  }
  if (displayName && Array.isArray(displayName.extra)) {
    for (let i = displayName.extra.length - 1; i >= 0; i--) {
      const extra = displayName.extra[i];
      if (extra.insertion) return extra.insertion;
    }
  }
  return uuid;
}

function dateToString(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  const off = date.getTimezoneOffset();
  const sign = off > 0 ? "-" : "+";
  const absOff = Math.abs(off);
  const tzFormat = `${sign}${pad(Math.floor(absOff / 60))}${pad(absOff % 60)}`;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${tzFormat}`;
}

async function run() {
  console.log(`Starting Import...`);
  const rl = readline.createInterface({ input, output });

  try {
    await sequelize.authenticate();
    await sequelize.sync();

    const jsonPath = path.resolve(ROOT_DIR, "import data/mc modlogs.json");
    console.log(`Reading file: ${jsonPath}`);
    const rawData = fs.readFileSync(jsonPath, "utf-8");
    const data: McModLogs = JSON.parse(rawData);

    const cases = [...data.history];
    const activeCases = data.active || [];
    console.log(`Found ${cases.length} cases to process.`);

    let addedCount = 0;
    let skippedDuplicateCount = 0;
    let skippedNoMemberCount = 0;
    const unlinkedBans: {
      uuid: string;
      name: string;
      created: string;
      source: string;
      expires: string;
      reason: string;
    }[] = [];

    for (const item of cases) {
      const memberId = await resolveMember(item.playerUUID);
      const action = mapAction(item.type);
      const length = item.duration === -1 ? undefined : item.duration * 1000;
      const createdAt = new Date(item.time * 1000);
      const reason = item.reason;

      if (!memberId) {
        skippedNoMemberCount++;
        if (action === "ban") {
          const expiresStr =
            item.duration === -1
              ? "forever"
              : dateToString(new Date(item.time * 1000 + item.duration * 1000));
          unlinkedBans.push({
            uuid: item.playerUUID,
            name: item.playerName || item.playerUUID,
            created: dateToString(createdAt),
            source: getSource(item.adminDisplayName, item.adminUUID),
            expires: expiresStr,
            reason: item.reason,
          });
        }
        continue;
      }

      const moderatorId = await resolveMember(item.adminUUID);

      let shouldImport = true;
      if (action === "ban") {
        if (length === undefined) {
          const isActive = activeCases.some(
            (c) =>
              c.playerUUID === item.playerUUID &&
              c.type === item.type &&
              c.time === item.time,
          );
          if (!isActive) {
            process.stdout.write("\n");
            console.log(`\n--- Pending Ban Import ---`);
            console.log(`UUID: ${item.playerUUID}`);
            console.log(`Name: ${item.playerName}`);
            console.log(`Moderator: ${item.adminUUID}`);
            console.log(`Date: ${dateToString(createdAt)}`);
            console.log(`Reason: ${item.reason}`);
            const answer = await rl.question(
              "Do you want to import this ban? (y/N): ",
            );
            if (answer.toLowerCase() !== "y") {
              shouldImport = false;
            }
          }
        }
      }

      if (!shouldImport) {
        continue;
      }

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
          context: "spooncraft",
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
        context: "spooncraft",
      });
      addedCount++;
      process.stdout.write(
        `\rProcessed: ${addedCount + skippedDuplicateCount + skippedNoMemberCount}`,
      );
    }

    if (unlinkedBans.length > 0) {
      const unlinkedPath = path.resolve(
        ROOT_DIR,
        "import data/unlinked_bans.json",
      );
      fs.writeFileSync(unlinkedPath, JSON.stringify(unlinkedBans, null, 2));
      process.stdout.write("\n");
      console.log(
        `Wrote ${unlinkedBans.length} unlinked bans to ${unlinkedPath}`,
      );
    }

    console.log("\nImport Finished.");
    console.log(`Added: ${addedCount}`);
    console.log(`Skipped (Duplicate): ${skippedDuplicateCount}`);
    console.log(`Skipped (No Member): ${skippedNoMemberCount}`);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    rl.close();
    await sequelize.close();
  }
}

run();
