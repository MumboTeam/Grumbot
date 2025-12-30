const { Events, ChannelType } = require("discord.js");
const { Member } = require("../models");
const config = require("../config");
const { sequelize } = require("../models");
const { Subscription } = require("../models");
const { scheduleSubscription } = require("../utils/youtube");
const express = require("express");
const path = require("path");

const app = express();
const port = 3000;
app.use(express.json());

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    const mainGuild = client.guilds.cache.get(config.guildId);
    if (mainGuild) {
      // Cache guild members
      const memberCachePromises = client.guilds.cache.map(async (guild) => {
        try {
          const cached = await guild.members.fetch();
          console.log(`Cached ${cached.size} members for guild ${guild.name}`);
        } catch (err) {
          console.error(
            `Failed to cache members for guild ${guild.name}:\n`,
            err
          );
        }
      });

      // Cache recent messages for edit detection
      console.log(`Caching recent messages for ${mainGuild.name}...`);

      const messageCachePromises = mainGuild.channels.cache.map(
        async (channel) => {
          if (
            channel.type !== ChannelType.GuildCategory &&
            channel.type !== ChannelType.GuildForum &&
            channel.type !== ChannelType.GuildMedia &&
            channel.viewable
          ) {
            try {
              const messages = await channel.messages.fetch({ limit: 100 });
              console.log(
                `Cached ${messages.size} messages from #${channel.name}`
              );
            } catch (err) {
              console.warn(
                `Could not cache messages for #${channel.name}. Missing permissions?`
              );
            }
          }
        }
      );

      await Promise.all([...memberCachePromises, ...messageCachePromises]);
    }

    // Connect to the database
    await sequelize.authenticate();
    // await sequelize.sync({ force: true }); // Dev only
    console.log("Database connected");

    // Run sync in background to avoid blocking startup
    if (mainGuild) {
      runBackgroundSync(mainGuild).catch(console.error);
    }

    // Setup routes
    app.get("/api", (req, res) => {
      res.status(200).json({ message: "Mumbot API is running!" });
    });
    // We have to pass the client to the mc router so that it can log notebook messages
    // There may be a better way to do this
    const mcRouter = require("../routes/mc")(client);
    app.use("/api/mc", mcRouter);

    // Youtube stuff
    const youtubeRouter = require("../routes/youtube")(client);
    app.use(
      "/api/youtube",
      express.text({ type: "application/atom+xml" }),
      youtubeRouter
    );

    // Leaderboard API
    const leaderboardRouter = require("../routes/leaderboard");
    app.use("/api/leaderboard", leaderboardRouter);

    // Serve Static Website
    app.use("/leaderboard", express.static(path.join(__dirname, "../website")));

    //Start the server
    await new Promise((resolve) => {
      app.listen(port, () => {
        console.log(`Webserver listening on port ${port}`);
        resolve();
      });
    });

    // Schedule Youtube subscriptions
    const subscriptions = await Subscription.findAll();
    subscriptions.forEach((subscription) => {
      scheduleSubscription(subscription.channelId, subscription.expiresAt);
    });

    console.log(`Logged in as ${client.user.tag}!`);
  },
};

async function runBackgroundSync(guild) {
  console.log("Starting background member sync...");
  const dbMembers = await Member.findAll({
    attributes: ["id", "inServer"],
  });
  const dbMemberMap = new Map(dbMembers.map((m) => [m.id, m]));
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
        nickname: member.nickname,
        avatar: member.displayAvatarURL(),
        color: member.displayColor,
        inServer: true,
      });
    } else {
      const dbMem = dbMemberMap.get(id);
      if (!dbMem.inServer) {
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
