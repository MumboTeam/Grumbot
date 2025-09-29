const { Events, EmbedBuilder } = require("discord.js");
const { COLORS, IDS } = require("../utils/constants");
const { getTimeSince } = require("../utils/time");

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    //Check that we are paying attention to the right server
    if (member.guild.id != IDS.MAIN_GUILD) {
      return;
    }

    const client = member.client;
    const age = getTimeSince(member.user.createdAt);

    const log = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setAuthor({
        name: "Member Joined",
        iconURL: member.avatarURL() ?? member.user.avatarURL(),
      })
      .setDescription(`<@${member.id}> ${member.user.username}`)
      .addFields({
        name: "Account Age",
        value: `${age.years} years, ${age.months} months, ${age.days} days`,
      });

    client.channels.cache.get(IDS.LOG_CHANNEL).send({ embeds: [log] });
  },
};
