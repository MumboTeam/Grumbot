import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  InteractionContextType,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";
import db from "../../models/index.js";
import config from "../../config.js";
import { xpForLevel, levelForXp } from "../../xp/index.js";
import xpService from "../../services/xpService.js";
import { fromMillis } from "../../utils/time.js";

const { Member } = db;

function generateProgressBar(percent: number, length: number = 33) {
  const p = Math.max(0, Math.min(1, percent));
  const filled = Math.round(p * length);
  const empty = length - filled;
  return "▓".repeat(filled) + "░".repeat(empty);
}

export default {
  deployOptions: { staff: true, main: true },
  data: new SlashCommandBuilder()
    .setName("calculate")
    .setDescription("Calculate XP and messages needed to reach a target level")
    .addIntegerOption((option) =>
      option
        .setName("level")
        .setDescription("The target level you want to reach")
        .setRequired(true)
        .setMinValue(1),
    )
    .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetLevel = interaction.options.getInteger("level", true);
    const targetUser = interaction.member as GuildMember;

    if (interaction.channelId !== config.rankCheckChannelId) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    } else {
      await interaction.deferReply();
    }

    const [member] = await Member.findOrCreate({
      where: { id: targetUser.id },
    });

    const currentXp = member.xp ?? 0;
    const currentLevel = levelForXp(currentXp);
    const targetXp = xpForLevel(targetLevel);

    if (currentXp >= targetXp) {
      const pastXp = currentXp - targetXp;
      const timesOver =
        targetXp > 0 ? (currentXp / targetXp).toFixed(2) : "Infinity";

      const embedColor = targetUser.displayColor || 0xe45655;
      const embed = new EmbedBuilder()
        .setColor(embedColor)
        .setAuthor({
          name: targetUser.user.username,
          iconURL: targetUser.displayAvatarURL(),
        })
        .setDescription(
          `**Level ${targetLevel}**\n` +
            `Current XP: **${currentXp.toLocaleString()}** (Level ${currentLevel})\n` +
            `Target XP: **${targetXp.toLocaleString()}**\n\n` +
            `You are **${pastXp.toLocaleString()} XP** past this level! ` +
            `You have achieved Level ${targetLevel} **${timesOver} times over!**`,
        );

      return interaction.followUp({ embeds: [embed] });
    }
    const remainingXp = targetXp - currentXp;

    const percent = Math.min(1, currentXp / targetXp);
    const percentStr = (percent * 100).toFixed(2);

    const activeMultiplier = await xpService.getMultiplier(
      targetUser,
      interaction.channelId,
    );

    const avgXpBase = (config.xp.awardMax + config.xp.awardMin) / 2;
    const avgXp = avgXpBase * activeMultiplier;

    const minPerMsg = Math.floor(config.xp.awardMin * activeMultiplier);
    const maxPerMsg = Math.floor(config.xp.awardMax * activeMultiplier);

    const minMessages = Math.ceil(remainingXp / maxPerMsg);
    const maxMessages = Math.ceil(remainingXp / minPerMsg);
    const avgMessages = Math.ceil(remainingXp / avgXp);

    const totalSeconds = avgMessages * config.xp.cooldown;
    const timeRemainingStr = fromMillis(totalSeconds * 1000);

    const progressBar = generateProgressBar(percent, 33);
    const embedColor = targetUser.displayColor || 0xe45655;

    const embed = new EmbedBuilder()
      .setColor(embedColor)
      .setAuthor({
        name: targetUser.user.username,
        iconURL: targetUser.displayAvatarURL(),
      })
      .setDescription(
        `**Level ${targetLevel}**\n` +
          `Current XP: **${currentXp.toLocaleString()}** (Level ${currentLevel})\n` +
          `Target XP: **${targetXp.toLocaleString()}**\n` +
          `Remaining XP: **${remainingXp.toLocaleString()}**\n\n` +
          `XP per message: **${minPerMsg} - ${maxPerMsg}**` +
          (activeMultiplier !== 1
            ? ` *(x${activeMultiplier} multiplier!)*\n`
            : `\n`) +
          `Messages remaining: **${minMessages} - ${maxMessages}** (avg. ${avgMessages})\n` +
          `Cooldown remaining: **${timeRemainingStr}**\n` +
          `\`${progressBar}\` (${percentStr}%)`,
      );

    await interaction.followUp({ embeds: [embed] });
  },
};
