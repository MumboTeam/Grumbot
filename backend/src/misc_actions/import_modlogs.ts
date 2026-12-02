import fs from "node:fs";
import path from "node:path";
import db from "../models/index.js";
import { ROOT_DIR } from "../utils/paths.js";

const { sequelize, Member, Case } = db;

interface ModlogUser {
  id: string;
  username: string;
  avatarURL: string | null;
}

interface ModlogEntry {
  user: ModlogUser;
  mod: ModlogUser;
  caseNum: number;
  type: "verbal" | "warn" | "mute" | "unmute" | "kick" | "ban" | "unban";
  limit: number | null;
  reason: string;
  createdAt: string;
}

interface ModlogData {
  logs: ModlogEntry[];
}

// Helpers
const memberCache = new Set<string>();

async function resolveMember(user: ModlogUser): Promise<void> {
  if (!user || !user.id || user.id.trim() === "") return;
  if (memberCache.has(user.id)) return;

  const member = await Member.findByPk(user.id, { attributes: ["id"] });
  if (!member) {
    await Member.create({
      id: user.id,
      username: user.username,
      avatar: user.avatarURL,
    });
  }

  memberCache.add(user.id);
}

async function run() {
  console.log("Starting Import...");

  try {
    await sequelize.authenticate();
    await sequelize.sync();

    const jsonPath = path.resolve(ROOT_DIR, "import data/modlogs.json");
    if (!fs.existsSync(jsonPath)) {
      console.log(`modlogs.json not found at ${jsonPath}, skipping.`);
      return;
    }

    console.log(`Reading file: ${jsonPath}`);
    const rawData = fs.readFileSync(jsonPath, "utf-8");
    const data: ModlogData = JSON.parse(rawData);

    const logs = data.logs || [];
    console.log(`Found ${logs.length} cases to process.`);

    let addedCount = 0;
    let skippedDuplicateCount = 0;

    for (const log of logs) {
      await resolveMember(log.user);
      await resolveMember(log.mod);

      // Duplicate Check
      const existing = await Case.findByPk(log.caseNum);
      if (existing) {
        skippedDuplicateCount++;
      } else {
        await Case.create({
          id: log.caseNum,
          memberId: log.user.id,
          moderatorId:
            log.mod.id && log.mod.id.trim() !== "" ? log.mod.id : null,
          action: log.type.replace(" [Auto]", "") as
            | "verbal"
            | "warn"
            | "mute"
            | "unmute"
            | "kick"
            | "ban"
            | "unban",
          length: log.limit ? log.limit * 60000 : undefined, // Convert minutes to millis
          reason: log.reason,
          context: "discord",
          createdAt: new Date(log.createdAt + " GMT+0100"),
        });
        addedCount++;
      }
      process.stdout.write(
        `\rProcessed: ${addedCount + skippedDuplicateCount}`,
      );
    }

    console.log("\nImport Finished.");
    console.log(`Added: ${addedCount}`);
    console.log(`Skipped (Duplicate): ${skippedDuplicateCount}`);
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await sequelize.close();
  }
}

run();
