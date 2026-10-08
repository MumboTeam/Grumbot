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
  path.join(__dirname, "../../../assets/fonts/AtkinsonHyperlegible-Bold.ttf"),
  {
    family: "Atkinson Hyperlegible",
    weight: "bold",
  },
);

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("generatespooncraftbanner")
    .setDescription("Generate a Spooncraft banner")
    .addAttachmentOption((option) =>
      option
        .setName("background")
        .setDescription("The background image to use")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("text")
        .setDescription("Text to include")
        .setRequired(true)
        .setMaxLength(200),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await validatePermissions(
      interaction,
      ["events", "spooncraft"],
      "generate a Spooncraft banner",
    );
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    const backgroundAttachment = interaction.options.getAttachment(
      "background",
      true,
    );
    const text = interaction.options.getString("text", true);

    if (!backgroundAttachment.contentType?.startsWith("image/")) {
      return await interaction.followUp({
        content: "The attachment must be an image.",
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      const width = 1920;
      const height = 1080;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Cover: maintain aspect ratio, crop to fill
      const backgroundImage = await loadImage(backgroundAttachment.url);
      const bgAspect = backgroundImage.width / backgroundImage.height;
      const canvasAspect = width / height;

      let drawWidth, drawHeight, drawX, drawY;

      if (bgAspect > canvasAspect) {
        drawHeight = height;
        drawWidth = height * bgAspect;
        drawX = (width - drawWidth) / 2;
        drawY = 0;
      } else {
        drawWidth = width;
        drawHeight = width / bgAspect;
        drawX = 0;
        drawY = (height - drawHeight) / 2;
      }

      ctx.drawImage(backgroundImage, drawX, drawY, drawWidth, drawHeight);

      const fontSize = 160;
      const fontFamily = "Atkinson Hyperlegible";
      const topPadding = 80;
      const sidePadding = 40;
      const verticalPadding = 50;

      const fontString = `bold ${fontSize}px "${fontFamily}"`;

      ctx.font = fontString;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";

      const textMetrics = ctx.measureText(text);
      const textWidth = textMetrics.width;

      // Cap height for box sizing and vertical centering
      const capMetrics = ctx.measureText("H");
      const capHeight = capMetrics.actualBoundingBoxAscent;

      const boxX = 0;
      const boxY = topPadding;
      const boxWidth = textWidth + sidePadding * 2;
      const boxHeight = capHeight + verticalPadding * 2;

      // Offscreen canvas for knockout effect (white bg with transparent text)
      const textCanvas = createCanvas(boxWidth, boxHeight);
      const textCtx = textCanvas.getContext("2d");

      textCtx.fillStyle = "#FFFFFF";
      textCtx.fillRect(0, 0, boxWidth, boxHeight);

      // destination-out punches holes in the white rect where text is drawn
      textCtx.globalCompositeOperation = "destination-out";
      textCtx.font = fontString;
      textCtx.textBaseline = "alphabetic";
      textCtx.textAlign = "left";
      textCtx.fillStyle = "#000000";
      textCtx.globalAlpha = 1;

      const textY = verticalPadding + capHeight;
      textCtx.fillText(text, sidePadding, textY);

      // Draw text section with shadow
      ctx.globalCompositeOperation = "source-over";
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetX = 5;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(textCanvas, boxX, boxY);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      // Logo at bottom right
      const logoPath = path.join(
        __dirname,
        "../../../assets/images/spooncraft_full.png",
      );
      const logoImage = await loadImage(logoPath);

      const logoMaxWidth = width * 0.45;

      let logoWidth = logoImage.width;
      let logoHeight = logoImage.height;

      const scale = logoMaxWidth / logoWidth;
      logoWidth *= scale;
      logoHeight *= scale;

      const logoX = width - logoWidth - 30;
      const logoY = height - logoHeight - 15;

      // Draw logo with shadow
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetX = 8;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(logoImage, logoX, logoY, logoWidth, logoHeight);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

      const buffer = canvas.toBuffer("image/jpeg", { quality: 0.9 });

      const attachment = new AttachmentBuilder(buffer, {
        name: "spooncraft-banner.jpg",
      });

      await interaction.followUp({
        content: "Spooncraft banner generated successfully!",
        files: [attachment],
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      logger.error("Error generating image:", error);
      await interaction.followUp({
        content: "There was an error generating the Spooncraft banner.",
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
