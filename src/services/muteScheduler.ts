import { Client } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import config from "../config.js";
import { CaseInstance } from "../models/case.js";
import { PollingScheduler } from "../utils/scheduler.js";
import { logger } from "../utils/logger.js";

const { Case } = db;

// 24 hours
const POLL_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours
const MUTE_RECOVERY_WINDOW = 48 * 60 * 60 * 1000; // 48 hours
const MAX_REALISTIC_MUTE_DURATION = 365 * 24 * 60 * 60 * 1000; // 1 year

let muteScheduler: PollingScheduler<CaseInstance>;

export const initMuteScheduler = (client: Client) => {
  muteScheduler = new PollingScheduler(
    POLL_INTERVAL,
    async () => {
      const now = Date.now();
      logger.info("Checking active spooncraft/events mutes...");
      const cases = await Case.findAll({
        where: {
          action: {
            [Op.in]: ["Mute", "Unmute"],
          },
          context: {
            [Op.in]: ["Spooncraft", "Events"],
          },
          createdAt: {
            [Op.gt]: new Date(
              now - MAX_REALISTIC_MUTE_DURATION - MUTE_RECOVERY_WINDOW,
            ),
          },
        },
        order: [["createdAt", "DESC"]],
      });

      const latestCases = new Map<string, CaseInstance>();
      for (const c of cases) {
        const key = `${c.memberId}-${c.context}`;
        if (!latestCases.has(key)) {
          latestCases.set(key, c);
        }
      }

      const validMutes: CaseInstance[] = [];
      for (const c of latestCases.values()) {
        if (c.action === "Mute" && c.length != null) {
          validMutes.push(c);
        }
      }

      logger.info(`Found ${validMutes.length} valid mute(s) to check.`);

      return validMutes;
    },
    (mute) => `${mute.memberId}-${mute.context}`,
    (mute) => new Date(mute.createdAt.getTime() + Number(mute.length)),
    async (mute) => await handleMuteExpiration(client, mute),
  );

  muteScheduler.init();
};

export function scheduleMuteTimer(mute: any) {
  if (!muteScheduler || !mute.length || !mute.createdAt) return;
  muteScheduler.schedule(mute);
}

export function cancelMuteTimer(memberId: string, context: string) {
  if (!muteScheduler) return;
  muteScheduler.cancel(`${memberId}-${context}`);
}

async function handleMuteExpiration(client: Client, mute: any) {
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
      logger.info(`${mute.context} mute expired for ${member.user.username}`);
      await member.roles.remove(roleId, "Automatic mute expiration");
    }
  } catch (e) {
    logger.error(`Failed to handle mute expiration for case ${mute.id}:`, { error: e });
  }
}
