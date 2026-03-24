import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags,
  InteractionContextType,
} from "discord.js";
import db from "../../models/index.js";
import config from "../../config.js";
import { validatePermissions } from "../../services/accessControl.js";
import { CUSTOM_ISSUE } from "../../templates/errors.js";
import { logger } from "../../utils/logger.js";
const { Member } = db;

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("unlinkminecraft")
    .setDescription("Unlink minecraft accounts from a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to unlink minecraft accounts from")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("The type of minecraft account to unlink")
        .addChoices(
          { name: "bedrock", value: "bedrock" },
          { name: "java", value: "java" },
        )
        .setRequired(true),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser = interaction.options.getUser("user", true);
    const type = interaction.options.getString("type") as "bedrock" | "java";
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["spooncraftAdmin"],
      "unlink minecraft accounts",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    const [member] = await Member.findOrCreate({
      where: { id: targetUser.id },
    });
    if (type === "bedrock") {
      if (!member.bedrockId) {
        logger.warn(
          `/${interaction.commandName} - ${targetUser.username} doesn't have a linked bedrock account`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE(
            `${targetUser.username} doesn't have a linked bedrock account`,
          ),
        );
      }
      member.bedrockId = null;
      member.bedrockUsername = null;
    } else {
      if (!member.javaId) {
        logger.warn(
          `/${interaction.commandName} - ${targetUser.username} doesn't have a linked java account`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
          },
        );
        return await interaction.followUp(
          CUSTOM_ISSUE(
            `${targetUser.username} doesn't have a linked java account`,
          ),
        );
      }
      member.javaId = null;
      member.javaUsername = null;
    }
    await member.save();
    logger.info(
      `/${interaction.commandName} - Unlinked ${type} account from ${targetUser.username}`,
      {
        user: `${interaction.user.username} (${interaction.user.id})`,
        guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
      },
    );
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setDescription(
            ` <:succeed:1420296192302121001> Unlinked ${type} account from ${targetUser.username}`,
          )
          .setColor(parseInt(config.colors.success)),
      ],
    });
  },
};
