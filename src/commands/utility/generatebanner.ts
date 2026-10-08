import {
  SlashCommandBuilder,
  InteractionContextType,
  MessageFlags,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  AttachmentBuilder,
} from "discord.js";
import { createCanvas, loadImage, registerFont } from "canvas";
import { validatePermissions } from "../../services/accessControl.js";
import { logger } from "../../utils/logger.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

registerFont(
  path.join(__dirname, "../../../assets/fonts/LeagueSpartan-Bold.ttf"),
  {
    family: "League Spartan",
    weight: "bold",
  },
);

const bannerFiles = [
  "banner0.png",
  "banner1.png",
  "banner2.png",
  "banner3.png",
  "banner4.png",
  "banner5.png",
];

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("generatebanner")
    .setDescription("Generate a banner with custom text")
    .addStringOption((option) =>
      option
        .setName("text")
        .setDescription("Text to display on the banner")
        .setRequired(true)
        .setMaxLength(200),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["events", "spooncraft", "moderator"],
      "generate a banner",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    const text = interaction.options.getString("text", true).toUpperCase();

    try {
      const randomBanner =
        bannerFiles[Math.floor(Math.random() * bannerFiles.length)];
      const bannerPath = path.join(
        __dirname,
        `../../../assets/images/banners/${randomBanner}`,
      );
      const backgroundImage = await loadImage(bannerPath);

      const width = backgroundImage.width;
      const height = backgroundImage.height;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      ctx.drawImage(backgroundImage, 0, 0);

      const fontSize = 120;
      const fontFamily = "League Spartan";
      const horizontalPadding = 80;
      const verticalPadding = 110;

      const fontString = `bold ${fontSize}px "${fontFamily}"`;

      ctx.font = fontString;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "center";

      const textMetrics = ctx.measureText(text);
      const textWidth = textMetrics.width;

      // Cap height for box sizing
      const capMetrics = ctx.measureText("H");
      const capHeight = capMetrics.actualBoundingBoxAscent;

      const boxWidth = textWidth + horizontalPadding * 2;
      const boxHeight = capHeight + verticalPadding * 2;

      const boxX = (width - boxWidth) / 2;
      const boxY = (height - boxHeight) / 2;
      const radius = 20;

      ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
      ctx.shadowBlur = 20;
      ctx.shadowOffsetX = 5;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = "#fff7eb";
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxWidth, boxHeight, radius);
      ctx.fill();

      ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = "#000000";
      const textY = boxY + verticalPadding + capHeight;
      ctx.fillText(text, width / 2, textY);

      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      const buffer = canvas.toBuffer("image/jpeg", { quality: 0.9 });

      const attachment = new AttachmentBuilder(buffer, {
        name: "banner.jpg",
      });

      await interaction.followUp({
        content: "Banner generated successfully!",
        files: [attachment],
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      logger.error("Error generating banner:", error);
      await interaction.followUp({
        content: "There was an error generating the banner.",
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
