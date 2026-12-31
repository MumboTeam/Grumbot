import { Events, ChannelType, Client, Guild, TextChannel } from "discord.js";
import db from "../models/index.js";
import config from "../config.js";
import { initYoutubeScheduler } from "../services/youtube.js";
import type { MemberInstance } from "../models/member.js";
import api from "../api/index.js";
import { scheduleCleanup } from "../utils/cleanup.js";
import { initScheduler } from "../services/reminderScheduler.js";
import { initMuteScheduler } from "../services/muteScheduler.js";
import { initBanScheduler } from "../services/banScheduler.js";
import { initStatsScheduler } from "../services/statsScheduler.js";
import {
  initActivityStatsFlush,
  seedActiveVoiceStates,
} from "../services/activityStats.js";
import { logger } from "../utils/logger.js";

const { sequelize, floodgateSequelize, Member } = db;

async function runBackgroundSync(guild: Guild) {
  logger.info("Starting background member sync...");
  const dbMembers = await Member.findAll({
    attributes: ["id", "inServer"],
  });
  const dbMemberMap = new Map<string, MemberInstance>(
    dbMembers.map((m) => [m.id, m]),
  );
  const discordMembers = guild.members.cache;

  const memberIdsInDiscord = new Set(discordMembers.keys());
  const memberIdsInDb = new Set(dbMemberMap.keys());

  // 1. Bulk Update Departed Members
  const departedIds = [];
  for (const [id, member] of dbMemberMap) {
    if (member.inServer && !memberIdsInDiscord.has(id)) {
      departedIds.push(id);
    }
  }

  if (departedIds.length > 0) {
    logger.info(`Marking ${departedIds.length} members as departed...`);
    await Member.update({ inServer: false }, { where: { id: departedIds } });
  }

  // 2. Identify New & Returning Members
  const toCreate = [];
  const toSetReturningIds = [];

  for (const [id, member] of discordMembers) {
    if (member.user.bot) continue;

    if (!memberIdsInDb.has(id)) {
      toCreate.push({
        id: id,
        username: member.user.username,
        displayname: member.displayName,
        nickname: member.nickname ?? undefined,
        avatar: member.displayAvatarURL(),
        color: member.displayColor,
        inServer: true,
      });
    } else {
      const dbMem = dbMemberMap.get(id);
      if (dbMem && !dbMem.inServer) {
        toSetReturningIds.push(id);
      }
    }
  }

  // 3. Bulk Execute Changes
  if (toCreate.length > 0) {
    logger.info(`Creating ${toCreate.length} new members...`);
    await Member.bulkCreate(toCreate);
  }

  if (toSetReturningIds.length > 0) {
    logger.info(`Marking ${toSetReturningIds.length} members as returning...`);
    await Member.update(
      { inServer: true },
      { where: { id: toSetReturningIds } },
    );
  }

  logger.info("Background member sync complete.");
}

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: Client) {
    // 1. Initial Setup Promise (DB Connect)
    const dbPromise = (async () => {
      await sequelize.authenticate();
      await sequelize.sync();
      // await sequelize.sync({ alter: true });
      await floodgateSequelize.authenticate();
      await floodgateSequelize.sync();

      logger.info("Database connected");
    })();

    // 2. Caching Promise (Discord Data)
    let mainGuildMembersLoaded = false;
    const cachingPromise = (async () => {
      const mainGuild = client.guilds.cache.get(config.guildId);
      if (mainGuild) {
        // Cache guild members
        const memberCachePromises = client.guilds.cache.map(async (guild) => {
          try {
            const cached = await guild.members.fetch();
            if (guild.id === mainGuild.id) mainGuildMembersLoaded = true;
            logger.debug(
              `Cached ${cached.size} members for guild ${guild.name}`,
            );
          } catch (err) {
            logger.error(`Failed to cache members for guild ${guild.name}:`, {
              error: err,
            });
          }
        });

        // Cache recent messages
        logger.debug(`Caching recent messages for ${mainGuild.name}...`);
        const messageCachePromises = mainGuild.channels.cache.map(
          async (channel) => {
            if (
              channel.type !== ChannelType.GuildCategory &&
              channel.type !== ChannelType.GuildForum &&
              channel.type !== ChannelType.GuildMedia &&
              channel.viewable &&
              channel.isTextBased()
            ) {
              try {
                const messages = await (channel as TextChannel).messages.fetch({
                  limit: 100,
                });
                logger.debug(
                  `Cached ${messages.size} messages from #${channel.name}`,
                );
              } catch (error) {
                logger.warn(
                  `Could not cache messages for #${channel.name}. Missing permissions?`,
                  error,
                );
              }
            }
          },
        );

        const memberSync = Promise.all(memberCachePromises).then(() => {
          seedActiveVoiceStates(mainGuild);
        });

        await Promise.all([memberSync, ...messageCachePromises]);
      }
    })();

    const serverPromise = api(client);

    // Wait for critical services before background sync
    await Promise.all([dbPromise, cachingPromise, serverPromise]);

    // Run sync in background (requires DB + Cache)
    const mainGuild = client.guilds.cache.get(config.guildId);
    if (mainGuild && !mainGuildMembersLoaded) {
      // The sync would mark every member missing from the cache as departed
      logger.warn("Skipping background member sync: members failed to load");
    } else if (mainGuild) {
      runBackgroundSync(mainGuild).catch((err) =>
        logger.error("Background sync failed", err),
      );
    }

    // Schedule Youtube subscriptions
    initYoutubeScheduler();

    // Start Session Cleanup Loop
    scheduleCleanup();

    // Start Reminder Scheduler
    initScheduler(client);

    // Start Mute Scheduler
    initMuteScheduler(client);

    // Start Ban Scheduler
    initBanScheduler(client);

    // Start Stats Scheduler
    initStatsScheduler(client);

    initActivityStatsFlush();

    logger.info(`Logged in as ${client.user!.tag}!`);
  },
};
