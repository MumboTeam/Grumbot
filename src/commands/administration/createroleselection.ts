import {
  ChatInputCommandInteraction,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import { validatePermissions } from "../../services/accessControl.js";
import { buildRoleSelectionMessages } from "../../services/roleSelection.js";
import { logger } from "../../utils/logger.js";

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("createroleselection")
    .setDescription(
      "Send the role selection messages in the channel the command was used in",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    const result = await validatePermissions(
      interaction,
      ["admin"],
      "create role selection messages",
    );
    if (!result.ok) {
      return await interaction.reply(result.reply);
    }

    if (!interaction.inCachedGuild()) return;

    const channel = interaction.channel;
    if (!channel?.isSendable()) {
      await interaction.reply({
        content: "This command must be used in a channel.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const { spoonJar, sporkJar } = buildRoleSelectionMessages(
      interaction.guild,
    );

    await channel.send(spoonJar);
    await channel.send(sporkJar);

    logger.info(
      `Role selection messages sent by ${interaction.user.username} in #${channel.name}`,
    );

    await interaction.followUp({
      content: "Role selection messages sent!",
      flags: MessageFlags.Ephemeral,
    });
  },
};
