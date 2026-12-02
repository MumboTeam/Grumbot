import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  InteractionContextType,
  MessageFlags,
} from "discord.js";
import setCommand from "./remind/set.js";
import listCommand from "./remind/list.js";
import deleteCommand from "./remind/delete.js";
import editCommand from "./remind/edit.js";

export default {
  deployOptions: { staff: true },
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("Manage your reminders")
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((subcommand) =>
      subcommand.setName("set").setDescription("Create a new reminder"),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("list")
        .setDescription("View active reminders")
        .addBooleanOption((option) =>
          option
            .setName("hidden")
            .setDescription("Default: true")
            .setRequired(false),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("delete")
        .setDescription("Cancel an active reminder")
        .addIntegerOption((option) =>
          option
            .setName("id")
            .setDescription("The ID of the reminder to delete")
            .setRequired(true),
        ),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("edit")
        .setDescription("Edit an active reminder")
        .addIntegerOption((option) =>
          option
            .setName("id")
            .setDescription("The ID of the reminder to edit")
            .setRequired(true),
        ),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const subcommand = interaction.options.getSubcommand();

    switch (subcommand) {
      case "set":
        await setCommand.execute(interaction);
        break;
      case "list":
        await listCommand.execute(interaction);
        break;
      case "delete":
        await deleteCommand.execute(interaction);
        break;
      case "edit":
        await editCommand.execute(interaction);
        break;
      default:
        await interaction.reply({
          content: "Unknown subcommand.",
          flags: MessageFlags.Ephemeral,
        });
    }
  },
};
