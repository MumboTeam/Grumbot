const { Events, ChannelType } = require("discord.js");
const { guildId, notebookChannelId } = require("../config.json");
const { sequelize } = require("../models");
const express = require("express");
const mcRouter = require("../routes/mc");

const app = express();
const port = 3000;
app.use(express.json());

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    const mainGuild = client.guilds.cache.get(guildId);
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

    // Start the database
    await sequelize.authenticate();
    // await sequelize.sync({ force: true }); // Dev only
    console.log("Database connected");

    // Start the webserver
    app.get("/", (req, res) => {
      res.status(200).json({ message: "Mumbot API is running!" });
    });
    app.use("/mc", mcRouter);

    app.listen(port, () => {
      console.log(`Webserver listening on port ${port}`);
    });

    console.log(`Logged in as ${client.user.tag}!`);
  },
};
