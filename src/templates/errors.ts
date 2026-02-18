import { EmbedBuilder } from "discord.js";
import config from "../config.js";

export const INVALID_DURRATION = () => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> Invalid durration specified. Please use a value like "5m", "3h", or "1d"`,
        ),
    ],
    ephemeral: true,
  };
};

export const SELF_MODERATE = (action: string) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} yourself!`,
        ),
    ],
    ephemeral: true,
  };
};

export const BOT_MODERATE = (action: string) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} bots!`,
        ),
    ],
    ephemeral: true,
  };
};

export const ROLE_ISSUE = (action: string, user: string) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} ${user} because their highest role is equal to or higher than yours.`,
        ),
    ],
    ephemeral: true,
  };
};

export const BOT_ROLE_ISSUE = (action: string, user: string) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> I cannot ${action} ${user} because their highest role is equal to or higher than mine.`,
        ),
    ],
    ephemeral: true,
  };
};

export const INSUFFICIENT_PERMISSIONS = (action: string) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You don't have permission to ${action}.`,
        ),
    ],
    ephemeral: true,
  };
};

export const GENERIC_ISSUE = () => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(`<:fail:1420458665160478921> An error occurred`),
    ],
    ephemeral: true,
  };
};

export const CUSTOM_ISSUE = (message: string) => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(`<:fail:1420458665160478921> ${message}`),
    ],
    ephemeral: true,
  };
};
