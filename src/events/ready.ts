import { Events, ChannelType, Client, Guild, TextChannel } from "discord.js";
import db from "../models/index.js";
import config from "../config.js";
import { scheduleSubscription } from "../services/youtube.js";
import type { MemberInstance } from "../models/member.js";
import api from "../api/index.js";
import { scheduleCleanup } from "../utils/cleanup.js";
import { initScheduler } from "../services/reminderScheduler.js";
import { initMuteScheduler } from "../services/muteScheduler.js";

const { sequelize, floodgateSequelize, Subscription, Member } = db;

async function runBackgroundSync(guild: Guild) {
  console.log("Starting background member sync...");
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
    console.log(`Marking ${departedIds.length} members as departed...`);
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
    console.log(`Creating ${toCreate.length} new members...`);
    await Member.bulkCreate(toCreate);
  }

  if (toSetReturningIds.length > 0) {
    console.log(`Marking ${toSetReturningIds.length} members as returning...`);
    await Member.update(
      { inServer: true },
      { where: { id: toSetReturningIds } },
    );
  }

  console.log("Background member sync complete.");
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

      console.log("Database connected");
    })();

    // 2. Caching Promise (Discord Data)
    const cachingPromise = (async () => {
      const mainGuild = client.guilds.cache.get(config.guildId);
      if (mainGuild) {
        // Cache guild members
        const memberCachePromises = client.guilds.cache.map(async (guild) => {
          try {
            const cached = await guild.members.fetch();
            console.log(
              `Cached ${cached.size} members for guild ${guild.name}`,
            );
          } catch (err) {
            console.error(
              `Failed to cache members for guild ${guild.name}:\n`,
              err,
            );
          }
        });

        // Cache recent messages
        console.log(`Caching recent messages for ${mainGuild.name}...`);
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
                console.log(
                  `Cached ${messages.size} messages from #${channel.name}`,
                );
              } catch (error) {
                console.warn(
                  `Could not cache messages for #${channel.name}. Missing permissions?`,
                  error,
                );
              }
            }
          },
        );

        await Promise.all([...memberCachePromises, ...messageCachePromises]);
      }
    })();

    const serverPromise = api(client);

    // Wait for critical services before background sync
    await Promise.all([dbPromise, cachingPromise, serverPromise]);

    // Run sync in background (requires DB + Cache)
    const mainGuild = client.guilds.cache.get(config.guildId);
    if (mainGuild) {
      runBackgroundSync(mainGuild).catch(console.error);
    }

    // Schedule Youtube subscriptions
    const subscriptions = await Subscription.findAll();
    subscriptions.forEach((subscription) => {
      scheduleSubscription(subscription.channelId, subscription.expiresAt);
    });

    // Start Session Cleanup Loop
    scheduleCleanup();

    // Start Reminder Scheduler
    initScheduler(client);

    // Start Mute Scheduler
    initMuteScheduler(client);

    console.log(`Logged in as ${client.user!.tag}!`);
  },
};
