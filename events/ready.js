const { Events, ChannelType } = require("discord.js");
const { guildId } = require("../config.json");

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    // Cache guild members
    client.guilds.cache.forEach(async (guild) => {
      try {
        const cached = await guild.members.fetch();
        console.log(`Cached ${cached.size} members for guild ${guild.name}`);
      } catch (err) {
        console.error(`Failed to cache members for guild ${guild.name}:\n`, err);
      }
    });

    // Cache recent messages for edit detection
    const mainGuild = client.guilds.cache.get(guildId);
    if (mainGuild) {
      console.log(`Caching recent messages for ${mainGuild.name}...`);

      mainGuild.channels.cache.forEach(async (channel) => {
        if (
          channel.type != ChannelType.GuildCategory &&
          channel.type != ChannelType.GuildForum &&
          channel.type != ChannelType.GuildMedia
        ) {
          try {
            const messages = await channel.messages.fetch({ limit: 100 });
            console.log(
              `Cached ${messages.size} messages from #${channel.name}`
            );
          } catch (err) {
            if (err.code == 50001) {
              console.warn(
                `Missing permissions in #${channel.name}, skipping...`
              );
            } else {
              console.error(
                `Failed to cache messages from #${channel.name}:\n`,
                err
              );
            }
          }
        }
      });
    }

    // Start the webserver


    console.log(`Logged in as ${client.user.tag}`);
  },
};
