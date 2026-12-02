import fs from "node:fs";
import { Client, GatewayIntentBits, Collection, GuildMember } from "discord.js";
import pLimit from "p-limit";
import db from "../models/index.js";
import config from "../config.js";
import path from "node:path";
import { ROOT_DIR } from "../utils/paths.js";
import { MemberAttributes } from "../models/member.js";
import type { LinkedPlayerAttributes } from "../models/linkedPlayer.js";

const { sequelize, floodgateSequelize } = db;

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

interface LinkedPlayer {
  UserID: string;
  UUID: string | null;
  XUID: string | null;
  Notifications: boolean;
  EventNotifications: boolean;
  Banned: boolean;
}

// Helper to fetch username with simple in-memory cache
const usernameCache = new Map<string, string>();
async function fetchJavaUsername(uuid: string): Promise<string | null> {
  if (usernameCache.has(uuid)) return usernameCache.get(uuid)!;
  try {
    const response = await fetch(
      `https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`,
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { name: string };
    usernameCache.set(uuid, data.name);
    return data.name;
  } catch {
    return null;
  }
}
async function fetchBedrockUsername(xuid: string): Promise<string | null> {
  if (usernameCache.has(xuid)) return usernameCache.get(xuid)!;
  try {
    const response = await fetch(
      `https://api.geysermc.org/v2/xbox/gamertag/${xuid}`,
    );
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as { gamertag: string };
    usernameCache.set(xuid, data.gamertag);
    return data.gamertag;
  } catch {
    return null;
  }
}

async function run(): Promise<void> {
  try {
    console.log("Starting import...");
    await sequelize.authenticate();
    await sequelize.sync();
    await floodgateSequelize.authenticate();
    await floodgateSequelize.sync();
    await client.login(config.secrets.token);

    // Load and Sort Data
    const rawFile = fs.readFileSync(
      path.join(ROOT_DIR, "import data/linked players.json"),
      "utf8",
    );
    const processedFile = rawFile
      .replace(/"UserID":\s*(\d+)/g, '"UserID":"$1"')
      .replace(/"XUID":\s*(\d+)/g, '"XUID":"$1"');

    const rawData = JSON.parse(processedFile);
    const players: LinkedPlayer[] = Array.isArray(rawData) ? rawData : [];

    console.log(`Loaded ${players.length} linked accounts from JSON.`);

    const allUserIds = players.map((e) => e.UserID);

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

    for (const player of players) {
      const member = membersFound.get(player.UserID);

      if (member) {
        upsertBuffer.push({
          id: player.UserID,
          username: member.user.username,
          displayname: member.displayName,
          avatar: member.displayAvatarURL({ extension: "png" }),
          color: member.displayColor,
          inServer: true,
          javaId: player.UUID,
          javaUsername: player.UUID
            ? await fetchJavaUsername(player.UUID)
            : null,
          bedrockId: player.XUID,
          bedrockUsername: player.XUID
            ? await fetchBedrockUsername(player.XUID)
            : null,
          spooncraft: true,
          spooncraftNotifications: player.Notifications,
          spooncraftEvents: player.EventNotifications,
        });
      } else {
        totalRest++;
        fallbackPromises.push(
          restLimit(async () => {
            try {
              const user = await client.users.fetch(player.UserID);
              upsertBuffer.push({
                id: player.UserID,
                username: user.username,
                displayname: user.username,
                avatar: user.displayAvatarURL({ extension: "png" }),
                inServer: false,
                javaId: player.UUID,
                javaUsername: player.UUID
                  ? await fetchJavaUsername(player.UUID)
                  : null,
                bedrockId: player.XUID,
                bedrockUsername: player.XUID
                  ? await fetchBedrockUsername(player.XUID)
                  : null,
                spooncraft: true,
                spooncraftNotifications: player.Notifications,
                spooncraftEvents: player.EventNotifications,
              });
            } catch {
              console.warn(`Could not find user ${player.UserID} via REST.`);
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

      // Prepare LinkedPlayer buffer
      const linkedPlayerBuffer: LinkedPlayerAttributes[] = [];
      for (const member of upsertBuffer) {
        if (member.javaId && member.bedrockId) {
          linkedPlayerBuffer.push({
            bedrockId: Buffer.from(
              BigInt(member.bedrockId).toString(16).padStart(32, "0"),
              "hex",
            ),
            javaUniqueId: Buffer.from(member.javaId.replace(/-/g, ""), "hex"),
            javaUsername: member.javaUsername || "",
          });
        }
      }

      const DB_BATCH_SIZE = 1000;

      for (let i = 0; i < upsertBuffer.length; i += DB_BATCH_SIZE) {
        const batch = upsertBuffer.slice(i, i + DB_BATCH_SIZE);
        await db.Member.bulkCreate(batch, {
          updateOnDuplicate: [
            "username",
            "displayname",
            "avatar",
            "color",
            "inServer",
            "javaId",
            "javaUsername",
            "bedrockId",
            "bedrockUsername",
            "spooncraft",
            "spooncraftNotifications",
            "spooncraftEvents",
          ],
        });
        console.log(`  - Upserted Members batch ${i / DB_BATCH_SIZE + 1}`);
      }

      // The member hook doesn't work for bulk create actions
      if (linkedPlayerBuffer.length > 0) {
        console.log(
          `Upserting ${linkedPlayerBuffer.length} linked players to Floodgate DB...`,
        );
        for (let i = 0; i < linkedPlayerBuffer.length; i += DB_BATCH_SIZE) {
          const batch = linkedPlayerBuffer.slice(i, i + DB_BATCH_SIZE);
          await db.LinkedPlayer.bulkCreate(batch, {
            updateOnDuplicate: ["javaUniqueId", "javaUsername"],
          });
          console.log(
            `  - Upserted LinkedPlayers batch ${i / DB_BATCH_SIZE + 1}`,
          );
        }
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
