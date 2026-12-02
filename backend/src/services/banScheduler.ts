import { Client } from "discord.js";
import db from "../models/index.js";
import { Op } from "sequelize";
import config from "../config.js";
import { CaseInstance } from "../models/case.js";
import { PollingScheduler } from "../utils/scheduler.js";
import { logger } from "../utils/logger.js";

const { Case } = db;

const POLL_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours
const BAN_RECOVERY_WINDOW = 48 * 60 * 60 * 1000; // 48 hours
const MAX_REALISTIC_BAN_DURATION = 365 * 24 * 60 * 60 * 1000; // 1 year

let banScheduler: PollingScheduler<CaseInstance>;

export const initBanScheduler = (client: Client) => {
  banScheduler = new PollingScheduler(
    POLL_INTERVAL,
    async () => {
      const now = Date.now();
      logger.info("Checking active event bans...");
      const cases = await Case.findAll({
        where: {
          action: {
            [Op.in]: ["ban", "unban"],
          },
          context: "events",
          createdAt: {
            [Op.gt]: new Date(
              now - MAX_REALISTIC_BAN_DURATION - BAN_RECOVERY_WINDOW,
            ),
          },
        },
        order: [["createdAt", "DESC"]],
      });

      const latestCases = new Map<string, CaseInstance>();
      for (const c of cases) {
        if (!latestCases.has(`${c.memberId}-${c.context}`)) {
          latestCases.set(`${c.memberId}-${c.context}`, c);
        }
      }

      const validBans: CaseInstance[] = [];
      for (const c of latestCases.values()) {
        if (c.action === "ban" && c.length != null) {
          validBans.push(c);
        }
      }

      return validBans;
    },
    (ban) => `${ban.memberId}-${ban.context}`,
    (ban) => new Date(ban.createdAt.getTime() + Number(ban.length)),
    async (ban) => await handleBanExpiration(client, ban),
  );

  banScheduler.init();
};

export function scheduleBanTimer(ban: CaseInstance) {
  if (!banScheduler || !ban.length || !ban.createdAt) return;
  banScheduler.schedule(ban);
}

export function cancelBanTimer(memberId: string, context: string) {
  if (!banScheduler) return;
  banScheduler.cancel(`${memberId}-${context}`);
}

async function handleBanExpiration(client: Client, ban: CaseInstance) {
  try {
    const guild = client.guilds.cache.get(config.guildId);
    if (!guild) return;

    const member = await guild.members.fetch(ban.memberId).catch(() => null);
    if (!member) {
      logger.warn(
        `Ban expiry: member ${ban.memberId} not in guild, they may have left while banned.`,
      );
      return;
    }

    if (member.roles.cache.has(config.minecraft.eventsBannedRoleId)) {
      logger.info(`${ban.context} ban expired for ${member.user.username}`);
      await member.roles.remove(
        config.minecraft.eventsBannedRoleId,
        "Automatic ban expiration",
      );
    }
  } catch (e) {
    logger.error(`Failed to handle ban expiration for case ${ban.id}:`, e);
  }
}
