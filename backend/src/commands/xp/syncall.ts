import {
  SlashCommandBuilder,
  InteractionContextType,
  EmbedBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
} from "discord.js";
import db from "../../models/index.js";
import config from "../../config.js";
import { levelForXp } from "../../xp/index.js";
import { logger } from "../../utils/logger.js";
import { validatePermissions } from "../../services/accessControl.js";

const { Member } = db;

function generateProgressBar(percent: number, length: number = 20) {
  const p = Math.max(0, Math.min(1, percent));
  const filled = Math.round(p * length);
  const empty = length - filled;
  return "▓".repeat(filled) + "░".repeat(empty);
}

export default {
  deployOptions: { main: true },
  data: new SlashCommandBuilder()
    .setName("syncall")
    .setDescription("Sync all member leveling roles according to their XP")
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply();

    const result = await validatePermissions(interaction, ["admin"], "add xp");
    if (!result.ok) {
      return await interaction.followUp(result.reply);
    }

    const discordMembers = await interaction.guild!.members.fetch();
    const dbMembers = await Member.findAll({
      attributes: ["id", "xp"],
      raw: true,
    });

    const dbMembersMap = new Map<string, number | undefined>();
    for (const m of dbMembers) {
      dbMembersMap.set(m.id, m.xp);
    }

    const totalMembers = discordMembers.size;
    let processedCount = 0;
    let membersChangedCount = 0;
    let rolesAddedTotal = 0;
    let rolesRemovedTotal = 0;

    let lastUpdate = Date.now();

    const rewards = config.xp.rewards;

    for (const member of discordMembers.values()) {
      const xp = dbMembersMap.get(member.id) ?? 0;
      const level = levelForXp(xp);

      const rolesToAdd: string[] = [];
      const rolesToRemove: string[] = [];

      for (const [levelStr, roleId] of Object.entries(rewards)) {
        const reqLevel = Number(levelStr);
        const hasRole = member.roles.cache.has(roleId);

        if (level >= reqLevel) {
          // Should have
          if (!hasRole) rolesToAdd.push(roleId);
        } else {
          // Shouldn't have
          if (hasRole) rolesToRemove.push(roleId);
        }
      }

      if (rolesToAdd.length > 0 || rolesToRemove.length > 0) {
        membersChangedCount++;
        rolesAddedTotal += rolesToAdd.length;
        rolesRemovedTotal += rolesToRemove.length;

        try {
          if (rolesToAdd.length > 0) {
            await member.roles.add(rolesToAdd);
          }
          if (rolesToRemove.length > 0) {
            await member.roles.remove(rolesToRemove);
          }
        } catch (e) {
          logger.error(
            `[/syncall] Failed to modify roles for ${member.user.username}: `,
            { error: e instanceof Error ? e.message : e },
          );
        }
      }

      processedCount++;

      if (Date.now() - lastUpdate > 2000) {
        lastUpdate = Date.now();
        const percent = processedCount / totalMembers;

        const progressEmbed = new EmbedBuilder()
          .setColor(parseInt(config.colors.primary, 16))
          .setDescription(
            `**Syncing Role Progress**\nProcessed: **${processedCount}** / **${totalMembers}**\n\`${generateProgressBar(percent)}\`\n\nMembers updated so far: **${membersChangedCount}**`,
          );

        await interaction
          .editReply({ embeds: [progressEmbed] })
          .catch(() => {});
      }
    }

    const finalEmbed = new EmbedBuilder()
      .setColor(parseInt(config.colors.success, 16))
      .setTitle("Sync Complete")
      .setDescription(
        `<:succeed:1420296192302121001> Successfully processed **${totalMembers}** members.\nMade changes to **${membersChangedCount}** members.\nAdded **${rolesAddedTotal}** missing roles and removed **${rolesRemovedTotal}** extra roles.`,
      );

    await interaction.editReply({ embeds: [finalEmbed] });
  },
};
