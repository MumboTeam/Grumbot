const { MessageFlags, EmbedBuilder } = require("discord.js");
const { colors } = require("../config.json");
const { SELF_MODERATE, BOT_MODERATE, ROLE_ISSUE, BOT_ROLE_ISSUE} = require("../utils/errors");

async function checkRoles(interaction, targetUser, action = "moderate") {
  // Self moderation check
  if (targetUser.id === interaction.user.id) {
    return {
      ok: false,
      reply: SELF_MODERATE(action),
    };
  }

  // Bot moderation check
  if (targetUser.bot) {
    return {
      ok: false,
      reply: BOT_MODERATE(action),
    };
  }

  const targetMember = await interaction.guild.members.fetch(targetUser.id);
  const executorMember = interaction.member;

  const targetHighestRole = targetMember.roles.highest;
  const executorHighestRole = executorMember.roles.highest;

  if (targetHighestRole.position >= executorHighestRole.position) {
    return {
      ok: false,
      reply: ROLE_ISSUE(action, targetUser.username),
    };
  }

  const botMember = await interaction.guild.members.fetch(
    interaction.client.user.id
  );

  if (targetHighestRole.position >= botMember.roles.highest.position) {
    return {
      ok: false,
      reply: BOT_ROLE_ISSUE(action, targetUser.username),
    };
  }

  return { ok: true, targetMember };
}

module.exports = { checkRoles };
