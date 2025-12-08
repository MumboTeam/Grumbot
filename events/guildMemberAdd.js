const { Events, EmbedBuilder } = require("discord.js");
const config = require("../config");
const { getTimeSince } = require("../utils/time");

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    //Check that we are paying attention to the right server
    if (member.guild.id != config.guildId) {
      return;
    }

    const client = member.client;
    const age = getTimeSince(member.user.createdAt);

    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.success))
      .setAuthor({
        name: "Member Joined",
        iconURL: member.avatarURL() ?? member.user.avatarURL(),
      })
      .setDescription(`<@${member.id}> ${member.user.username}`)
      .addFields({
        name: "Account Age",
        value: `${age.years} years, ${age.months} months, ${age.days} days`,
      });

    client.channels.cache.get(config.logChannelId).send({ embeds: [log] });
  },
};
