import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  PermissionFlagsBits,
  EmbedBuilder,
  InteractionContextType,
} from "discord.js";
import db from "../../models/index.js";
import config from "../../config.js";
import { validatePermissions } from "../../services/accessControl.js";
import { logger } from "../../utils/logger.js";

const { Member } = db;

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("addxp")
    .setDescription("Add XP to a user")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to add XP to")
        .setRequired(true),
    )
    .addNumberOption((option) =>
      option
        .setName("amount")
        .setDescription("The amount of XP to add")
        .setRequired(true),
    )
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser = interaction.options.getMember("user") as GuildMember;
    const amount = interaction.options.getNumber("amount") as number;
    await interaction.deferReply();

    const result = await validatePermissions(interaction, ["admin"], "add xp");
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    const [member] = await Member.findOrCreate({
      where: { id: targetUser.id },
    });
    member.xp = (member.xp ?? 0) + amount;
    await member.save();
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setDescription(
            ` <:succeed:1420296192302121001> Added ${amount} XP to ${targetUser.user.username}`,
          )
          .setColor(parseInt(config.colors.success)),
      ],
    });
    logger.info(
      `/${interaction.commandName} - Added ${amount} XP to ${targetUser.user.username}`,
      {
        user: `${interaction.user.username} (${interaction.user.id})`,
        guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
      },
    );
  },
};
