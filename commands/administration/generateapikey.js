const {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
} = require("discord.js");
const { ApiKey, Member } = require("../../models");
const { v4: uuidv4 } = require("uuid");

module.exports = {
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

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const comment = interaction.options.getString("comment");

    try {
      // Ensure the member exists in our DB
      const [member] = await Member.findOrCreate({
        where: {
          id: interaction.user.id,
          username: interaction.user.username,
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
