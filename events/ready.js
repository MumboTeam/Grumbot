const { Events } = require("discord.js");

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    client.guilds.cache.forEach(async (guild) => {
      try {
        const cached = await guild.members.fetch();
        console.log(`Cached ${cached.size} members for guild ${guild.name}`);
      } catch (err) {
        console.error(`Failed to cache members for guild ${guild.name}:`, err);
      }
    });
    
    console.log(`Logged in as ${client.user.tag}`);
  },
};
