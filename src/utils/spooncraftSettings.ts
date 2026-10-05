import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ComponentType,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import db from "../models/index.js";
import config from "../config.js";
import { CUSTOM_ISSUE } from "../templates/errors.js";

const { Member } = db;

export default async function spooncraftSettings(
  interaction: ButtonInteraction,
) {
  const settings = await Member.findOne({
    where: { id: interaction.user.id },
  });

  if (!settings) return;

  if (settings.spooncraft == null) {
    await interaction.reply(
      CUSTOM_ISSUE(
        "You must be a member of Spooncraft to adjust these settings.",
      ),
    );
    return;
  }

  let notifications = settings.spooncraftNotifications;
  let events = settings.spooncraftEvents;

  function getPayload(disabled = false) {
    const embed = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(
        `### :gear: Settings\n**Notifications are ${notifications ? "enabled" : "disabled"}**\nYou can use the buttons below to enable or disable pings for important server announcements. They are enabled by default. Keep in mind you may miss important information if you choose to disable them.\n\n**Event notifications are ${events ? "enabled" : "disabled"}**\nYou can use the buttons below to enable or disable pings for event announcements. They are enabled by default.`,
      );

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("SpooncraftNotifications")
        .setLabel("Notifications")
        .setStyle(notifications ? ButtonStyle.Danger : ButtonStyle.Success)
        .setEmoji({ name: "🔔" })
        .setDisabled(disabled),
      new ButtonBuilder()
        .setCustomId("SpooncraftEvents")
        .setLabel("Events")
        .setStyle(events ? ButtonStyle.Danger : ButtonStyle.Success)
        .setEmoji({ name: "🎉" })
        .setDisabled(disabled),
    );

    return {
      embeds: [embed],
      components: [row],
    };
  }

  await interaction.reply({
    ...getPayload(),
    flags: MessageFlags.Ephemeral,
  });

  const response = await interaction.fetchReply();

  const collector = response.createMessageComponentCollector({
    componentType: ComponentType.Button,
    filter: (i) => i.user.id === interaction.user.id,
    time: 60 * 1000,
  });

  collector.on("collect", async (interaction) => {
    try {
      if (!interaction.inCachedGuild()) return;

      if (interaction.customId === "SpooncraftNotifications") {
        notifications = !notifications;

        if (notifications) {
          await interaction.member.roles.add(
            config.minecraft.spooncraftNotificationsRole,
          );
        } else {
          await interaction.member.roles.remove(
            config.minecraft.spooncraftNotificationsRole,
          );
        }
        await settings.update({
          spooncraftNotifications: notifications,
        });

        await interaction.update(getPayload());
      } else if (interaction.customId === "SpooncraftEvents") {
        events = !events;

        if (events) {
          await interaction.member.roles.add(
            config.minecraft.spooncraftEventsRole,
          );
        } else {
          await interaction.member.roles.remove(
            config.minecraft.spooncraftEventsRole,
          );
        }
        await settings.update({
          spooncraftEvents: events,
        });

        await interaction.update(getPayload());
      }
      collector.resetTimer();
    } catch {
      /* ignore */
    }
  });

  collector.on("end", async () => {
    try {
      await interaction.editReply(getPayload(true));
    } catch {
      /* ignore */
    }
  });
}
