const { MessageFlags, EmbedBuilder } = require("discord.js");
const config = require("../config");

const INVALID_DURRATION = () => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> Invalid durration specified. Please use a value like "5m", "3h", or "1d"`
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

const SELF_MODERATE = (action) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} yourself!`
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

const BOT_MODERATE = (action) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} bots!`
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

const ROLE_ISSUE = (action, user) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} ${user} because their highest role is equal to or higher than yours.`
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

const BOT_ROLE_ISSUE = (action, user) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> I cannot ${action} ${user} because their highest role is equal to or higher than mine.`
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

const GENERIC_ISSUE = () => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(`<:fail:1420458665160478921> An error occurred`),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

module.exports = {
  INVALID_DURRATION,
  SELF_MODERATE,
  BOT_MODERATE,
  ROLE_ISSUE,
  BOT_ROLE_ISSUE,
  GENERIC_ISSUE,
};
