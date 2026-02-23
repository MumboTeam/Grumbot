import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import leaderboard from "./leaderboard.js";

export default {
  deployOptions: { global: true },
  data: new SlashCommandBuilder()
    .setName("top")
    .setDescription("View the leaderboard!")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user whose position to show (Default=self)")
        .setRequired(false),
    )
    .addNumberOption((option) =>
      option
        .setName("page")
        .setDescription("The page of the leaderboard to show")
        .setMinValue(1)
        .setRequired(false),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    await leaderboard.execute(interaction);
  },
};
