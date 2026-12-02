import {
  SlashCommandBuilder,
  AttachmentBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  InteractionContextType,
  MessageFlags,
} from "discord.js";
import { createRankCard } from "../../xp/createRankCard.js";
import db from "../../models/index.js";
import config from "../../config.js";

const { Member } = db;

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("rank")
    .setDescription("View your current rank!")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user whose rank to show (Default=self)"),
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser =
      (interaction.options.getMember("user") as GuildMember) ??
      (interaction.member as GuildMember);

    if (interaction.channelId !== config.rankCheckChannelId) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    const [member] = await Member.findOrCreate({
      where: { id: targetUser.id },
    });

    const buffer = await createRankCard(targetUser, member.xp ?? 0);
    const file = new AttachmentBuilder(buffer);

    await interaction.followUp({
      files: [file],
    });
  },
};
