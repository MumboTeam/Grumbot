import fs from "node:fs";
import { Client, GatewayIntentBits, Collection, GuildMember } from "discord.js";
import pLimit from "p-limit";
import db from "../models/index.js";
import type { MemberAttributes } from "../models/member.js";
import config from "../config.js";
import path from "node:path";
import { ROOT_DIR } from "../utils/paths.js";

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

interface ImportEntry {
  id: string;
  xp: number;
}

async function run(): Promise<void> {
  try {
    console.log("Starting import...");
    await db.sequelize.authenticate();
    await db.sequelize.sync();
    await client.login(config.secrets.token);

    // Load and Sort Data
    const rawData: { users: Record<string, { xp: number }> } = JSON.parse(
      fs.readFileSync(
        path.join(ROOT_DIR, "import data/polarius data.json"),
        "utf-8",
      ),
    );
    const sortedEntries: ImportEntry[] = Object.entries(rawData.users)
      .map(([id, data]) => ({ id, xp: data.xp }))
      .sort((a, b) => b.xp - a.xp);

    const allUserIds = sortedEntries.map((e) => e.id);
    const top1000Ids = new Set(allUserIds.slice(0, 1000));

    const guild = await client.guilds.fetch(config.guildId);
    console.log(`Requesting ${allUserIds.length} members via Gateway`);

    const membersFound = new Collection<string, GuildMember>();

    const gatewayLimit = pLimit(5);
    const CHUNK_SIZE = 100;
    const gatewayPromises: Promise<void>[] = [];

    let completedBatches = 0;
    const totalBatches = Math.ceil(allUserIds.length / CHUNK_SIZE);

    for (let i = 0; i < allUserIds.length; i += CHUNK_SIZE) {
      gatewayPromises.push(
        gatewayLimit(async () => {
          const batch = allUserIds.slice(i, i + CHUNK_SIZE);
          try {
            const batchResult = await guild.members.fetch({ user: batch });
            batchResult.forEach((member) =>
              membersFound.set(member.id, member),
            );
            completedBatches++;
            process.stdout.write(
              `\rGateway Progress: ${completedBatches}/${totalBatches} batches`,
            );
          } catch (err) {
            console.error(`Error fetching batch starting at index ${i}:`, err);
          }
        }),
      );
    }

    await Promise.all(gatewayPromises);
    console.log();

    console.log(`Gateway lookup complete. Found ${membersFound.size} members.`);

    // Okay, now we have a huge memory buffer... let's do something with it
    const upsertBuffer: MemberAttributes[] = [];
    const restLimit = pLimit(10);
    const fallbackPromises: Promise<void>[] = [];
    let completedRest = 0;
    let totalRest = 0;

    for (const entry of sortedEntries) {
      const member = membersFound.get(entry.id);

      if (member) {
        upsertBuffer.push({
          id: entry.id,
          username: member.user.username,
          displayname: member.displayName,
          avatar: member.displayAvatarURL({ extension: "png" }),
          color: member.displayColor,
          xp: entry.xp,
          inServer: true,
        });
      } else if (top1000Ids.has(entry.id)) {
        totalRest++;
        fallbackPromises.push(
          restLimit(async () => {
            try {
              const user = await client.users.fetch(entry.id);
              upsertBuffer.push({
                id: entry.id,
                username: user.username,
                displayname: user.username,
                avatar: user.displayAvatarURL({ extension: "png" }),
                xp: entry.xp,
                inServer: false,
              });
            } catch {
              console.warn(`Could not find user ${entry.id} via REST.`);
            } finally {
              completedRest++;
              process.stdout.write(
                `\rREST Fallback Progress: ${completedRest}/${totalRest} users`,
              );
            }
          }),
        );
      }
    }

    await Promise.all(fallbackPromises);
    console.log();

    // and actually update the database
    if (upsertBuffer.length > 0) {
      console.log(`Upserting ${upsertBuffer.length} records...`);
      const DB_BATCH_SIZE = 1000;

      for (let i = 0; i < upsertBuffer.length; i += DB_BATCH_SIZE) {
        const batch = upsertBuffer.slice(i, i + DB_BATCH_SIZE);
        await db.Member.bulkCreate(batch, {
          updateOnDuplicate: [
            "xp",
            "username",
            "displayname",
            "avatar",
            "color",
            "inServer",
          ],
        });
        console.log(`  - Upserted batch ${i / DB_BATCH_SIZE + 1}`);
      }
    }

    console.log(
      `✅ Import complete. Processed ${upsertBuffer.length} members total.`,
    );
  } catch (error) {
    console.error("Fatal error:", error);
  } finally {
    await db.sequelize.close();
    client.destroy();
  }
}

run();
