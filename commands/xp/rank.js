const {
  SlashCommandBuilder,
  MessageFlags,
  AttachmentBuilder,
} = require("discord.js");
const { createRankCard } = require("../../xp/createRankCard");
const { Member } = require("../../models");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rank")
    .setDescription("View your current rank!")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user whose rank to show (Default=self)")
    ),
  async execute(interaction) {
    const targetUser =
      interaction.options.getMember("user") ?? interaction.member;
    await interaction.deferReply();
    const [member] = await Member.findOrCreate({
      where: { id: targetUser.id },
    });
    await createRankCard(targetUser, member.xp);

    const file = new AttachmentBuilder("rank-card.png");

    await interaction.followUp({
      files: [file],
    });
  },
};
