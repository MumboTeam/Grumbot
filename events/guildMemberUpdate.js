const { Events, EmbedBuilder } = require("discord.js");
const config = require("../config");
const { Member } = require("../models");
const { getTimeSince } = require("../utils/time");

module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(oldMember, newMember) {
    //Check that we are paying attention to the right server
    if (newMember.guild.id != config.guildId) {
      return;
    }

    const client = newMember.client;
    if (newMember.user.bot) return;

    const removedRoles = oldMember.roles.cache.filter(
      (role) => !newMember.roles.cache.has(role.id)
    );
    if (removedRoles.size > 0) {
      const log = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: newMember.user.username,
          iconURL: newMember.avatarURL() ?? newMember.user.avatarURL(),
        })
        .setDescription(
          `<@${newMember.id}> **was removed from the \`${removedRoles.map(
            (r) => r.name
          )}\` role**`
        );

      client.channels.cache.get(config.logChannelId).send({ embeds: [log] });
    }

    // If the role(s) are present on the new member object but are not on the old one (i.e role(s) were added)
    const addedRoles = newMember.roles.cache.filter(
      (role) => !oldMember.roles.cache.has(role.id)
    );
    if (addedRoles.size > 0) {
      const log = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: newMember.user.username,
          iconURL: newMember.avatarURL() ?? newMember.user.avatarURL(),
        })
        .setDescription(
          `<@${newMember.id}> **was given the role \`${addedRoles.map(
            (r) => r.name
          )}\`**`
        );

      client.channels.cache.get(config.logChannelId).send({ embeds: [log] });
    }

    // Nickname update
    if (newMember.nickname != oldMember.nickname) {
      const log = new EmbedBuilder()
        .setColor(parseInt(config.colors.primary))
        .setAuthor({
          name: newMember.user.username,
          iconURL: newMember.avatarURL() ?? newMember.user.avatarURL(),
        })
        .setDescription(`<@${newMember.id}> **nickname changed**`)
        .addFields(
          { name: "Before", value: oldMember.nickname ?? "`None`" },
          { name: "After", value: newMember.nickname ?? "`None`" }
        );

      client.channels.cache.get(config.logChannelId).send({ embeds: [log] });
    }

    // Sync to DB
    const dbMember = await Member.findOne({ where: { id: newMember.id } });
    if (dbMember) {
      await dbMember.update({
        displayname: newMember.displayName,
        nickname: newMember.nickname,
        color: newMember.displayColor, // Roles update might change color
        avatar: newMember.displayAvatarURL(), // Guild avatar might change
      });
    }
  },
};
