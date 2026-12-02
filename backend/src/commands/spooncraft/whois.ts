import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  MessageFlags,
} from "discord.js";
import { getWhoisEmbed } from "../../services/commands/whoisService.js";
import { CUSTOM_ISSUE } from "../../templates/errors.js";
import { logger } from "../../utils/logger.js";

export default {
  deployOptions: { global: true },
  data: new SlashCommandBuilder()
    .setName("whois")
    .setDescription("Show information about a player")
    .addUserOption((option) =>
      option.setName("user").setDescription("The Discord user to search for"),
    )
    .addStringOption((option) =>
      option
        .setName("minecraft")
        .setDescription("The Minecraft user to search for (Java or Bedrock)"),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const user = interaction.options.getUser("user");
    const minecraft = interaction.options.getString("minecraft");

    if (!user && !minecraft) {
      logger.warn(
        `/${interaction.commandName} - No search parameters provided`,
        {
          user: `${interaction.user.username} (${interaction.user.id})`,
          guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        },
      );
      return interaction.reply(
        CUSTOM_ISSUE(
          "Please provide a Discord user or Minecraft username to search for",
        ),
      );
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const embed = await getWhoisEmbed(user, minecraft);

    if (!embed) {
      logger.warn(`/${interaction.commandName} - No user found for query`, {
        user: `${interaction.user.username} (${interaction.user.id})`,
        guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
        query: `${user?.id || ""} ${minecraft || ""}`,
      });
      return interaction.followUp(CUSTOM_ISSUE("User not found."));
    }

    await interaction.followUp({ embeds: [embed] });
  },
};
