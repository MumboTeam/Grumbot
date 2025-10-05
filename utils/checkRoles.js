const { MessageFlags, EmbedBuilder } = require("discord.js");
const { colors } = require("../config.json");

async function checkRoles(interaction, targetUser, action = "moderate") {
  // Self moderation check
  if (targetUser.id === interaction.user.id) {
    return {
      ok: false,
      replyOptions: {
        embeds: [
          new EmbedBuilder()
            .setColor(parseInt(colors.alert))
            .setDescription(
              `<:fail:1420458665160478921> You cannot ${action} yourself!`
            ),
        ],
        flags: MessageFlags.Ephemeral,
      },
    };
  }

  // Bot moderation check
  if (targetUser.bot) {
    return {
      ok: false,
      replyOptions: {
        embeds: [
          new EmbedBuilder()
            .setColor(parseInt(colors.alert))
            .setDescription(
              `<:fail:1420458665160478921> You cannot ${action} bots!`
            ),
        ],
        flags: MessageFlags.Ephemeral,
      },
    };
  }

  const targetMember = await interaction.guild.members.fetch(targetUser.id);
  const executorMember = interaction.member;

  const targetHighestRole = targetMember.roles.highest;
  const executorHighestRole = executorMember.roles.highest;

  if (targetHighestRole.position >= executorHighestRole.position) {
    return {
      ok: false,
      replyOptions: {
        embeds: [
          new EmbedBuilder()
            .setColor(parseInt(colors.alert))
            .setDescription(
              `<:fail:1420458665160478921> You cannot ${action} ${targetUser.tag} because their highest role (${targetHighestRole.name}) is equal to or higher than yours (${executorHighestRole.name}).`
            ),
        ],
        flags: MessageFlags.Ephemeral,
      },
    };
  }

  const botMember = await interaction.guild.members.fetch(
    interaction.client.user.id
  );

  if (targetHighestRole.position >= botMember.roles.highest.position) {
    return {
      ok: false,
      replyOptions: {
        embeds: [
          new EmbedBuilder()
            .setColor(parseInt(colors.alert))
            .setDescription(
              `<:fail:1420458665160478921> I cannot ${action} ${targetUser.tag} because their highest role (${targetHighestRole.name}) is equal to or higher than my highest role (${botMember.roles.highest.name}).`
            ),
        ],
        flags: MessageFlags.Ephemeral,
      },
    };
  }

  return { ok: true, targetMember };
}

module.exports = { checkRoles };
