import {
  ContextMenuCommandBuilder,
  ApplicationCommandType,
  UserContextMenuCommandInteraction,
  MessageFlags,
} from "discord.js";
import { getWhoisEmbed } from "../../services/commands/whoisService.js";
import { CUSTOM_ISSUE } from "../../templates/errors.js";

export default {
  deployOptions: { global: true },
  data: new ContextMenuCommandBuilder()
    .setName("Who Is?")
    .setType(ApplicationCommandType.User),

  async execute(interaction: UserContextMenuCommandInteraction) {
    if (!interaction.isUserContextMenuCommand()) return;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const embed = await getWhoisEmbed(interaction.targetUser, null);

    if (!embed) {
      return interaction.followUp(CUSTOM_ISSUE("User not found"));
    }

    await interaction.followUp({ embeds: [embed] });
  },
};
