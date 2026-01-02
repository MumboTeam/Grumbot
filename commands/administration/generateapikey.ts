import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  ChatInputCommandInteraction,
} from "discord.js";
import db from "../../models/index.js";
import { v4 as uuidv4 } from "uuid";

const { ApiKey, Member } = db;

export default {
  data: new SlashCommandBuilder()
    .setName("generateapikey")
    .setDescription("Generate an API key for the MC route")
    .addStringOption((option) =>
      option
        .setName("comment")
        .setDescription("A comment to describe what this key is for")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const comment = interaction.options.getString("comment");

    try {
      // Ensure the member exists in our DB
      const [member] = await Member.findOrCreate({
        where: {
          id: interaction.user.id,
        },
      });

      const key = uuidv4();

      await ApiKey.create({
        key,
        comment,
        memberId: member.id,
      });

      await interaction.followUp({
        content: `API Key Generated:\n\`${key}\`\n\nKeep this safe! It will not be shown again.`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error("Error generating API key:", error);
      await interaction.followUp({
        content: "There was an error generating the API key.",
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
