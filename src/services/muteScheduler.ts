import { Client } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import config from "../config.js";

const { Case, sequelize } = db;

const activeMuteTimers = new Set<number>();

export const initMuteScheduler = (client: Client) => {
  scheduleMutes(client);

  // Run the scheduler daily
  setInterval(
    () => {
      scheduleMutes(client);
    },
    24 * 60 * 60 * 1000,
  );
};

async function scheduleMutes(client: Client) {
  console.log("Checking active spooncraft/events mutes...");

  try {
    const now = Date.now();
    const MUTE_RECOVERY_WINDOW = 48 * 60 * 60 * 1000; // 48 hours
    const MAX_REALISTIC_MUTE_DURATION = 365 * 24 * 60 * 60 * 1000; // 1 year fallback maximum?? we don't need more than 24h, buttt

    const mutes = await Case.findAll({
      where: {
        action: "Mute",
        context: {
          [Op.in]: ["Spooncraft", "Events"],
        },
        length: {
          [Op.ne]: null as any,
        },
        createdAt: {
          [Op.gt]: new Date(
            now - MAX_REALISTIC_MUTE_DURATION - MUTE_RECOVERY_WINDOW,
          ),
        },
      },
    });

    let scheduledCount = 0;
    let expiredCount = 0;

    for (const mute of mutes) {
      scheduleMuteTimer(client, mute);
      if (
        mute.length &&
        mute.createdAt &&
        mute.createdAt.getTime() + Number(mute.length) <= now
      ) {
        expiredCount++;
      } else {
        scheduledCount++;
      }
    }

    console.log(
      `Mute scheduler initialized. Recovered/removed ${expiredCount} expired mutes and scheduled ${scheduledCount} future expirations.`,
    );
  } catch (error) {
    console.error("Error scheduling mutes:", error);
  }
}

export function scheduleMuteTimer(client: Client, mute: any) {
  if (!mute.length || !mute.createdAt) return;

  const now = Date.now();
  const MUTE_RECOVERY_WINDOW = 48 * 60 * 60 * 1000; // 48 hours
  const expirationTime = mute.createdAt.getTime() + Number(mute.length);

  // already tracking
  if (activeMuteTimers.has(mute.id)) {
    return;
  }

  if (expirationTime <= now) {
    // expired in the last 48 hours
    if (expirationTime >= now - MUTE_RECOVERY_WINDOW) {
      handleMuteExpiration(client, mute);
    }
  } else {
    // expires in the future
    const delay = expirationTime - now;

    // expires within 24 hours
    if (delay <= 24 * 60 * 60 * 1000) {
      activeMuteTimers.add(mute.id);
      setTimeout(() => {
        handleMuteExpiration(client, mute);
      }, delay);
    }
  }
}

export function cancelMuteTimer(muteId: number) {
  activeMuteTimers.delete(muteId);
}

async function handleMuteExpiration(client: Client, mute: any) {
  activeMuteTimers.delete(mute.id);

  try {
    const guild = client.guilds.cache.get(config.guildId);
    if (!guild) return;

    const member = await guild.members.fetch(mute.memberId).catch(() => null);
    if (!member) {
      return; // user doesn't exist
    }

    const roleId =
      mute.context === "Spooncraft"
        ? config.minecraft.spooncraftMutedRoleId
        : config.minecraft.eventsMutedRoleId;

    if (member.roles.cache.has(roleId)) {
      console.log(`${mute.context} mute expired for ${member.user.username}`);
      await member.roles.remove(roleId, "Automatic mute expiration");
    }
  } catch (e) {
    console.error(`Failed to handle mute expiration for case ${mute.id}:`, e);
  }
}
