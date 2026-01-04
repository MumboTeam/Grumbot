import { Events, ChannelType, Client, Guild, TextChannel } from "discord.js";
import db from "../models/index.js";
import config from "../config.js";
import { scheduleSubscription } from "../utils/youtube.js";
import express from "express";
import path from "path";
import mcRouter from "../routes/mc.js";
import youtubeRouter from "../routes/youtube.js";
import leaderboardRouter from "../routes/leaderboard.js";
import type { MemberInstance } from "../models/member.js";
import { initTriggers } from "../utils/initTriggers.js";

const { sequelize, Subscription, Member } = db;
const app = express();
const port = 3000;
app.use(express.json());

async function runBackgroundSync(guild: Guild) {
  console.log("Starting background member sync...");
  const dbMembers = await Member.findAll({
    attributes: ["id", "inServer"],
  });
  const dbMemberMap = new Map<string, MemberInstance>(
    dbMembers.map((m) => [m.id, m])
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
      { where: { id: toSetReturningIds } }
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

      // Initialize the triggers
      // Probably shouldn't be running this every time the bot restarts in prod
      // But that requires migrations, and isn't a big deal for now
      await initTriggers(sequelize);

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
              `Cached ${cached.size} members for guild ${guild.name}`
            );
          } catch (err) {
            console.error(
              `Failed to cache members for guild ${guild.name}:\n`,
              err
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
                  `Cached ${messages.size} messages from #${channel.name}`
                );
              } catch (error) {
                console.warn(
                  `Could not cache messages for #${channel.name}. Missing permissions?`,
                  error
                );
              }
            }
          }
        );

        await Promise.all([...memberCachePromises, ...messageCachePromises]);
      }
    })();

    // 3. Start Web Server
    app.get("/api", (req, res) => {
      res.status(200).json({ message: "Mumbot API is running!" });
    });
    app.use("/api/mc", mcRouter(client));
    app.use(
      "/api/youtube",
      express.text({ type: "application/atom+xml" }),
      youtubeRouter(client)
    );
    app.use("/api/leaderboard", leaderboardRouter);
    app.use(
      "/leaderboard",
      express.static(path.join(process.cwd(), "website"))
    );

    const serverPromise = new Promise<void>((resolve) => {
      app.listen(port, () => {
        console.log(`Webserver listening on port ${port}`);
        resolve();
      });
    });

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

    console.log(`Logged in as ${client.user!.tag}!`);
  },
};
