const { Events, EmbedBuilder } = require("discord.js");
const { Member } = require("../models");
const config = require("../config");

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member) {
    if (member.guild.id != config.guildId) return;
    if (member.user.bot) return;

    const client = member.client;
    const log = new EmbedBuilder()
      .setColor(parseInt(config.colors.alert))
      .setAuthor({
        name: "Member Left",
        iconURL: member.avatarURL() ?? member.user.avatarURL(),
      })
      .setDescription(`<@${member.id}> ${member.user.username}`);

    client.channels.cache.get(config.logChannelId).send({ embeds: [log] });

    const dbMember = await Member.findOne({
      where: { id: member.id },
    });

    if (dbMember) {
      await dbMember.update({ inServer: false });
    }
  },
};
