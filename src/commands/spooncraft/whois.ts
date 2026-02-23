import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import db from "../../models/index.js";
import { Op } from "sequelize";
import config from "../../config.js";

const { Member } = db;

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
      return interaction.reply({
        ephemeral: true,
        content: "Please provide a user or Minecraft username.",
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const conditions = [];

    if (user) conditions.push({ id: user.id });
    if (minecraft) {
      conditions.push(
        { javaId: minecraft },
        { javaUsername: minecraft },
        { bedrockId: minecraft },
        { bedrockUsername: minecraft },
      );
    }

    const member = await Member.findOne({
      where: {
        [Op.or]: conditions,
      },
    });

    if (!member) {
      return interaction.followUp({
        content: "User not found.",
      });
    }

    const embed = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setTitle(" <:mumbospoon:1470890286229094400> User Info")
      .addFields(
        [
          { name: "Discord", value: `<@${member.id}>` },
          { name: "Java Username", value: `\`${member.javaUsername}\`` },
          { name: "Java UUID", value: `\`${member.javaId}\`` },
          { name: "Bedrock Username", value: `\`${member.bedrockUsername}\`` },
          { name: "Bedrock XUID", value: `\`${member.bedrockId}\`` },
        ].filter(
          (field): field is { name: string; value: string } =>
            field.value !== "`null`" &&
            field.value !== "`undefined`" &&
            field.value !== "``",
        ),
      )
      .setThumbnail(
        member.avatar ?? "https://cdn.discordapp.com/embed/avatars/0.png",
      );

    await interaction.followUp({ embeds: [embed] });
  },
};
