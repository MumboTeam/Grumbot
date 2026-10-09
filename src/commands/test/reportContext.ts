import {
  ContextMenuCommandBuilder,
  ApplicationCommandType,
  MessageContextMenuCommandInteraction,
} from "discord.js";
import { executeReport } from "../../services/commands/reportService.js";

export default {
  deployOptions: { main: true },
  data: new ContextMenuCommandBuilder()
    .setName("Report")
    .setType(ApplicationCommandType.Message),

  async execute(interaction: MessageContextMenuCommandInteraction) {
    if (!interaction.isMessageContextMenuCommand()) return;

    await executeReport(interaction);
  },
};
