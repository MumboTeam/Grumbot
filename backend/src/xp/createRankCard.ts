import path from "node:path";
import {
  createCanvas,
  loadImage,
  registerFont,
  CanvasRenderingContext2D,
} from "canvas";
import GraphemeSplitter from "grapheme-splitter";
import { levelForXp, xpForLevel, getRank } from "./index.js";
import config from "../config.js";
import twemoji from "twemoji";
import { GuildMember } from "discord.js";
import { logger } from "../utils/logger.js";
import { BACKEND_DIR } from "../utils/paths.js";

const splitter = new GraphemeSplitter();

registerFont(path.join(BACKEND_DIR, "assets/fonts/LeagueSpartan-Regular.ttf"), {
  family: "League Spartan",
});
registerFont(path.join(BACKEND_DIR, "assets/fonts/LeagueSpartan-Bold.ttf"), {
  family: "League Spartan",
  weight: "bold",
});

function ellipsise(text: string, maxLength: number) {
  const graphemes = splitter.splitGraphemes(text);
  if (graphemes.length > maxLength) {
    return graphemes.slice(0, maxLength).join("") + "...";
  }
  return text;
}

interface Segment {
  content: string;
  type: "text" | "emoji";
}

async function drawSegmentedText(
  ctx: CanvasRenderingContext2D,
  segments: Segment[],
  startX: number,
  startY: number,
  baseFontSize: number,
) {
  let currentX = startX;

  const textFontSize = baseFontSize;
  const emojiSize = Math.round(baseFontSize * 0.9);

  const drawPromises: Promise<void>[] = [];

  for (const segment of segments) {
    const { content, type } = segment;

    if (type === "text") {
      // 1. Draw Text (Synchronous)
      ctx.font = `bold ${textFontSize}px "League Spartan"`;

      // default "top" baseline shifts the entire text downwards based on the max ascent,
      // which has issues with wierd unicode characters
      // switch to alphabetic and manually add the baseline offset (0.76em)
      // Thanks so so much for making me do this all you wacky name havers 💀
      ctx.textBaseline = "alphabetic";
      ctx.fillText(content, currentX, startY + textFontSize * 0.76);

      // Restore to top for everything else
      ctx.textBaseline = "top";

      currentX += ctx.measureText(content).width;
    } else if (type === "emoji") {
      // 2. Draw Emoji (Asynchronous - must load image)
      // Request the Twemoji image URL
      const parsed = twemoji.parse(content, {
        size: "72x72",
        callback: (icon: string, options: object) => {
          const opts = options as { base: string; size: string; ext: string };
          return `${opts.base}${opts.size}/${icon}.png`;
        },
      });

      // Extract the image URL from the parsed HTML
      const match = parsed.match(/src="([^"]+)"/);
      const imageUrl = match ? match[1] : null;

      if (imageUrl) {
        // Calculate the position of the emoji before the promise
        const drawX = currentX;
        const drawY = startY - 5;

        // Push a promise to load and draw the image
        drawPromises.push(
          loadImage(imageUrl)
            .then((image) => {
              ctx.drawImage(image, drawX, drawY, emojiSize, emojiSize);
            })
            .catch((err) => {
              logger.warn(`Error loading Twemoji for ${content}:`, err);
              // Fallback: If image fails to load, draw the emoji as text
              ctx.font = `${emojiSize}px League Spartan`;
              ctx.fillText(content, drawX, drawY);
            }),
        );

        currentX += emojiSize;
      } else {
        // Fallback: If Twemoji parsing fails entirely, draw the emoji as text
        ctx.font = `bold ${textFontSize}px League Spartan`;
        ctx.fillText(content, currentX, startY);
        currentX += ctx.measureText(content).width;
      }
    }
  }

  // WAIT FOR ALL EMOJIS TO BE DRAWN BEFORE RETURNING
  await Promise.all(drawPromises);
  return currentX;
}

function segmentStringForCanvas(inputString: string) {
  const graphemes = splitter.splitGraphemes(inputString);

  // In theory this should work for any emoji
  // const isEmoji = (grapheme: string) =>
  //   /\p{Emoji_Presentation}|\p{Emoji_Modifier}|\u200D|\ufe0f/u.test(grapheme);

  // It did not...
  // This is a broader filter, but we can rely on twemoji not finding an image
  // for regular text characters like "#", "*", "1", etc.
  const isEmoji = (grapheme: string) =>
    /\p{Emoji}|\p{Extended_Pictographic}/u.test(grapheme);

  const segments: Segment[] = [];
  let currentSegment: Segment | null = null;

  for (const grapheme of graphemes) {
    const type = isEmoji(grapheme) ? "emoji" : "text";

    if (type === "text") {
      if (!currentSegment || currentSegment.type !== "text") {
        // Start a new text segment
        currentSegment = { content: grapheme, type: "text" };
        segments.push(currentSegment);
      } else {
        // Append to existing text segment
        currentSegment.content += grapheme;
      }
    } else {
      // type is "emoji"
      // ALWAYS start a new segment for an emoji,
      // even if the previous grapheme was also an emoji.
      currentSegment = { content: grapheme, type: "emoji" };
      segments.push(currentSegment);
    }
  }

  return segments;
}

async function randomBackground(
  ctx: CanvasRenderingContext2D,
  roleColor: string,
) {
  const backgrounds = [
    { name: "grid", path: path.join(BACKEND_DIR, "assets/images/grid.png") },
    {
      name: "triangles",
      path: path.join(BACKEND_DIR, "assets/images/triangles.png"),
    },
    {
      name: "flutes",
      path: path.join(BACKEND_DIR, "assets/images/flutes.png"),
    },
  ];
  const choice = backgrounds[Math.floor(Math.random() * backgrounds.length)];
  const background = await loadImage(choice.path);

  ctx.drawImage(background, 0, 0);

  // Overlay with the role color
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = roleColor;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // For flutes, darken it a bit
  if (choice.name === "flutes") {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "rgba(0,0,0,0.02)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  ctx.globalCompositeOperation = "source-over";
}

function clampColorLumenance(color: number): number {
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;

  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b; // bt 709
  if (luma <= 215) return color;

  const scale = 215 / luma;
  const newR = Math.round(r * scale);
  const newG = Math.round(g * scale);
  const newB = Math.round(b * scale);

  return (newR << 16) | (newG << 8) | newB;
}

export async function createRankCard(member: GuildMember, xp: number) {
  // Setup
  const width = 1000;
  const height = 300;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const level = levelForXp(xp);
  const rank = await getRank(xp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);

  const barX = 265;
  const barY = 185;
  const barWidth = 675;
  const barHeight = 35;
  const percent = (xp - currentLevelXp) / (nextLevelXp - currentLevelXp);

  const roleColor =
    member.displayColor === 0
      ? "#E45655"
      : `#${member.displayColor.toString(16).padStart(6, "0")}`;
  let barGradient = null;
  // gradient role?
  const memberHighestRole = member.roles.highest;
  const roleColors = (
    memberHighestRole as unknown as {
      colors?: {
        primaryColor: number;
        secondaryColor?: number;
        tertiaryColor?: number;
      };
    }
  ).colors;

  if (roleColors?.secondaryColor) {
    barGradient = ctx.createLinearGradient(265, 0, 265 + barWidth * percent, 0);

    const prim = clampColorLumenance(roleColors.primaryColor ?? 0);
    const sec = clampColorLumenance(roleColors.secondaryColor ?? 0);

    barGradient.addColorStop(0, `#${prim.toString(16).padStart(6, "0")}`);

    if (roleColors.tertiaryColor) {
      const tert = roleColors.tertiaryColor ?? 0;
      barGradient.addColorStop(0.5, `#${sec.toString(16).padStart(6, "0")}`);
      barGradient.addColorStop(1, `#${tert.toString(16).padStart(6, "0")}`);
    } else {
      barGradient.addColorStop(1, `#${sec.toString(16).padStart(6, "0")}`);
    }
  }

  // --- BACKGROUND ---
  await randomBackground(ctx, roleColor);

  // --- CARD ---
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(35, 35, width - 70, height - 70, 25);
  ctx.fill();

  // --- PROGRESS BAR ---
  // Draw Track (Empty Bar)
  ctx.save();
  ctx.fillStyle = "#484B4E";
  ctx.beginPath();
  ctx.roundRect(barX, barY, barWidth, barHeight, barHeight / 2);
  ctx.fill();
  ctx.clip();

  // Draw Fill (Progress)
  ctx.fillStyle = barGradient ? barGradient : roleColor;
  ctx.fillRect(barX, barY, barWidth * percent, barHeight);
  ctx.restore();

  // --- TEXT ---
  ctx.textBaseline = "top";

  // PERCENTAGE
  ctx.font = "bold 25px League Spartan";
  if (percent >= 0.08) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#000000";
    ctx.fillText(
      `${Math.floor(percent * 100)}%`,
      barX + barWidth * percent - 5,
      barY + 8,
    );
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffffee";
    ctx.fillText(
      `${Math.floor(percent * 100)}%`,
      barX + barWidth * percent + 5,
      barY + 8,
    );
  }
  // 1. Username
  ctx.textAlign = "left";
  ctx.fillStyle = "#000000";
  await drawSegmentedText(
    ctx,
    segmentStringForCanvas(ellipsise(member.displayName, 15)),
    265 - 3,
    60 - 3,
    60,
  );

  ctx.font = "21px League Spartan";
  ctx.fillStyle = "#484B4E";
  ctx.fillText(`@${member.user.username}`, 265, 116 - 1);

  // 2. Rank
  ctx.textAlign = "right";
  ctx.font = "bold 30px League Spartan";
  ctx.fillStyle = "#000000";
  ctx.fillText("RANK", width - 60, 60 - 1);

  ctx.font = "bold 60px League Spartan";
  ctx.fillStyle = "#000000";
  ctx.fillText(`#${rank}`, width - 60, 90 - 3);

  // 3. Level
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 35px League Spartan";
  ctx.fillStyle = barGradient ? barGradient : roleColor;
  ctx.fillText(`LEVEL ${level}`, 265, 175 - 1);

  // 4. XP
  ctx.textAlign = "right";
  ctx.font = "bold 30px League Spartan";
  ctx.fillStyle = "#484B4E";
  ctx.fillText(` / ${nextLevelXp - currentLevelXp} XP`, width - 60, 175 - 1);

  // Calculate width to place the current XP next to it
  const totalXpWidth = ctx.measureText(
    ` / ${nextLevelXp - currentLevelXp} XP`,
  ).width;
  ctx.fillStyle = "#000000";
  ctx.fillText(
    (xp - currentLevelXp).toString(),
    width - 60 - totalXpWidth,
    175 - 1,
  );

  // 5. Messages left
  const xpLeft = nextLevelXp - xp;
  const minMessages = Math.ceil(xpLeft / config.xp.awardMax);
  const maxMessages = Math.ceil(xpLeft / config.xp.awardMin);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#7f8384";
  ctx.font = "21px League Spartan";
  ctx.fillText(
    minMessages == maxMessages
      ? `${minMessages} ${minMessages === 1 ? "message" : "messages"} to go!`
      : `${minMessages} - ${maxMessages} messages to go!`,
    265,
    230 - 1,
  );

  // 6. Total XP
  ctx.textAlign = "right";
  ctx.font = "21px League Spartan";
  ctx.fillText(`Total XP: ${xp}`, width - 60, 230 - 1);

  // --- AVATAR ---
  try {
    const avatarSize = 180;
    const avatarX = 60;
    const avatarY = 60;

    const avatarImage = await loadImage(
      member.displayAvatarURL({ extension: "png" }),
    );

    ctx.save();
    ctx.beginPath();
    ctx.arc(
      avatarX + avatarSize / 2,
      avatarY + avatarSize / 2,
      avatarSize / 2,
      0,
      Math.PI * 2,
      true,
    );
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatarImage, avatarX, avatarY, avatarSize, avatarSize);
    ctx.restore();
  } catch (error) {
    logger.warn("Error loading avatar:", error);
  }

  const buffer = canvas.toBuffer("image/png");
  return buffer;
}
