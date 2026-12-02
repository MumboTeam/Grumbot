import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ButtonBuilder,
  AttachmentBuilder,
} from "discord.js";
import config from "../../config.js";
import { logger } from "../../utils/logger.js";

import fs from "fs";
import path from "path";
import { validatePermissions } from "../../services/accessControl.js";
import { BACKEND_DIR } from "../../utils/paths.js";

export default {
  deployOptions: { main: true },
  data: new SlashCommandBuilder()
    .setName("infomessage")
    .setDescription("Post the spooncraft info message")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["spooncraftAdmin"],
      "post info the message",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    const thumbnail = new AttachmentBuilder(
      path.join(BACKEND_DIR, "assets/images/spooncraft.png"),
    );

    const info: EmbedBuilder[] = [];

    const baseDir = path.join(BACKEND_DIR, "assets/text/spooncraft");

    const welcomeText = fs.readFileSync(
      path.join(baseDir, "welcome.md"),
      "utf-8",
    );
    const rulesText = fs.readFileSync(path.join(baseDir, "rules.md"), "utf-8");
    const whitelistText = fs.readFileSync(
      path.join(baseDir, "whitelist.md"),
      "utf-8",
    );
    const ipsText = fs.readFileSync(path.join(baseDir, "ips.md"), "utf-8");
    const linksText = fs.readFileSync(path.join(baseDir, "links.md"), "utf-8");
    const settingsText = fs.readFileSync(
      path.join(baseDir, "settings.md"),
      "utf-8",
    );

    const welcome = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(welcomeText)
      .setThumbnail("attachment://spooncraft.png");

    const rules = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(rulesText);

    const whitelist = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(whitelistText);

    const ips = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(ipsText);

    const links = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(linksText);

    const settings = new EmbedBuilder()
      .setColor(parseInt(config.colors.primary))
      .setDescription(settingsText);

    info.push(welcome);
    info.push(rules);
    info.push(whitelist);
    info.push(ips);
    info.push(links);
    info.push(settings);

    const settingsButton = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("SpooncraftSettings")
        .setLabel("Settings")
        .setStyle(ButtonStyle.Primary),
    );

    if (interaction.channel?.isSendable()) {
      await interaction.channel.send({
        embeds: info,
        files: [thumbnail],
        components: [settingsButton],
      });
    }

    await interaction.followUp("Info message posted.");
    logger.info(
      `/${interaction.commandName} - Spooncraft info message posted`,
      {
        user: `${interaction.user.username} (${interaction.user.id})`,
        guild: `${interaction.guild?.name ?? "DM"}${interaction.guildId ? ` (${interaction.guildId})` : ""}`,
      },
    );
  },
};
