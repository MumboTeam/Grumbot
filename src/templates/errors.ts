import {
  EmbedBuilder,
  MessageFlags,
  InteractionReplyOptions,
} from "discord.js";
import config from "../config.js";

export const INVALID_DURRATION = (): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> Invalid durration specified. Please use a value like "5m", "3h", or "1d"`,
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const SELF_MODERATE = (action: string): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} yourself!`,
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const BOT_MODERATE = (action: string): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} bots!`,
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const ROLE_ISSUE = (
  action: string,
  user: string,
): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You cannot ${action} ${user} because their highest role is equal to or higher than yours.`,
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const BOT_ROLE_ISSUE = (
  action: string,
  user: string,
): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> I cannot ${action} ${user} because their highest role is equal to or higher than mine.`,
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const INSUFFICIENT_PERMISSIONS = (
  action: string,
): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          `<:fail:1420458665160478921> You don't have permission to ${action}.`,
        ),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const GENERIC_ISSUE = (): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(`<:fail:1420458665160478921> An error occurred`),
    ],
    flags: MessageFlags.Ephemeral,
  };
};

export const CUSTOM_ISSUE = (message: string): InteractionReplyOptions => {
  return {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(`<:fail:1420458665160478921> ${message}`),
    ],
    flags: MessageFlags.Ephemeral,
  };
};
