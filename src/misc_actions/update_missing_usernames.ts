import db from "../models/index.js";
import { Op } from "sequelize";

const { sequelize, floodgateSequelize } = db;

const usernameCache = new Map<string, string>();

async function fetchJavaUsername(uuid: string): Promise<string | null> {
  if (usernameCache.has(uuid)) return usernameCache.get(uuid)!;
  try {
    const response = await fetch(
      `https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`,
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { name: string };
    if (data && data.name) {
      usernameCache.set(uuid, data.name);
      return data.name;
    }
    return null;
  } catch (e) {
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
    if (data && data.gamertag) {
      usernameCache.set(xuid, data.gamertag);
      return data.gamertag;
    }
    return null;
  } catch (e) {
    return null;
  }
}

async function run(): Promise<void> {
  try {
    console.log("Starting missing username update process...");

    await sequelize.authenticate();
    await sequelize.sync();
    await floodgateSequelize.authenticate();
    await floodgateSequelize.sync();

    const membersToUpdate = await db.Member.findAll({
      where: {
        [Op.or]: [
          {
            javaId: { [Op.and]: [{ [Op.not]: null }, { [Op.ne]: "" }] },
            javaUsername: { [Op.or]: [null, ""] },
          },
          {
            bedrockId: { [Op.and]: [{ [Op.not]: null }, { [Op.ne]: "" }] },
            bedrockUsername: { [Op.or]: [null, ""] },
          },
        ],
      },
    });

    console.log(
      `Found ${membersToUpdate.length} members with missing usernames.`,
    );

    let updatedCount = 0;

    for (const member of membersToUpdate) {
      let updated = false;

      // Java
      if (member.javaId && !member.javaUsername) {
        console.log(
          `Fetching Java username for UUID ${member.javaId} (Member ID: ${member.id})...`,
        );
        const javaUsername = await fetchJavaUsername(member.javaId);
        if (javaUsername) {
          member.javaUsername = javaUsername;
          updated = true;
        } else {
          console.log(
            ` - Failed to fetch Java username for UUID ${member.javaId}`,
          );
        }
      }

      // Bedrock
      if (member.bedrockId && !member.bedrockUsername) {
        console.log(
          `Fetching Bedrock username for XUID ${member.bedrockId} (Member ID: ${member.id})...`,
        );
        const bedrockUsername = await fetchBedrockUsername(member.bedrockId);
        if (bedrockUsername) {
          member.bedrockUsername = bedrockUsername;
          updated = true;
        } else {
          console.log(
            ` - Failed to fetch Bedrock username for XUID ${member.bedrockId}`,
          );
        }
      }

      if (updated) {
        await member.save();
        updatedCount++;
        console.log(` - Successfully updated member ${member.id}`);
      }
    }

    console.log(`✅ Update complete. Updated ${updatedCount} members total.`);
  } catch (error) {
    console.error("Fatal error during username update process:", error);
  } finally {
    await db.sequelize.close();
  }
}

run();
