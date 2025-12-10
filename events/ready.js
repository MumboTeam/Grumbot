const { Events, ChannelType } = require("discord.js");
const config = require("../config");
const { sequelize } = require("../models");
const { Subscription } = require("../models");
const { scheduleSubscription } = require("../utils/youtube");
const express = require("express");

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

    // Setup routes
    app.get("/", (req, res) => {
      res.status(200).json({ message: "Mumbot API is running!" });
    });
    // We have to pass the client to the mc router so that it can log notebook messages
    // There may be a better way to do this
    const mcRouter = require("../routes/mc")(client);
    app.use("/mc", mcRouter);

    // Youtube stuff
    const youtubeRouter = require("../routes/youtube")(client);
    app.use(
      "/youtube",
      express.text({ type: "application/atom+xml" }),
      youtubeRouter
    );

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
