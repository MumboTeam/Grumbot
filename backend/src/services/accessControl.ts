import {
  ChatInputCommandInteraction,
  User,
  GuildMember,
  InteractionReplyOptions,
} from "discord.js";
import {
  SELF_MODERATE,
  BOT_MODERATE,
  ROLE_ISSUE,
  BOT_ROLE_ISSUE,
  GENERIC_ISSUE,
  INSUFFICIENT_PERMISSIONS,
} from "../templates/errors.js";
import config from "../config.js";
import { getMemberPermissions, type Permission } from "../utils/permissions.js";
import { logger } from "../utils/logger.js";

type CheckRolesSuccessWithMember = {
  ok: true;
  targetMember: GuildMember | null;
};
type CheckRolesSuccess = { ok: true };
type CheckRolesFailure = { ok: false; reply: InteractionReplyOptions };

/**
 * Validates whether an interaction executor has the required permissions to perform an action.
 * Can also optionally validate hierarchy against a target user.
 *
 * Checks for:
 * 1. Does the executor have one of the required permissions?
 * 2. Self-moderation (executor cannot moderate themselves).
 * 3. Bot moderation (target cannot be a bot).
 * 4. Role hierarchy (executor must have a higher role than the target).
 * 5. Bot role hierarchy (bot must have a higher role than the target).
 *
 * @param interaction - The command interaction.
 * @param permissions - Array of permission strings to check against (e.g. ["admin", "moderator"]).
 * @param action - A string describing the action (e.g., "ban", "kick") used in error messages. Defaults to "moderate".
 * @param targetUser - The user being targeted by the action. Optional.
 * @returns A promise resolving to a result object indicating success (optionally including the target member) or failure with an error reply.
 */
export async function validatePermissions(
  interaction: ChatInputCommandInteraction,
  permissions: Permission[],
  action: string,
  targetUser: User,
): Promise<CheckRolesSuccessWithMember | CheckRolesFailure>;

export async function validatePermissions(
  interaction: ChatInputCommandInteraction,
  permissions: Permission[],
  action?: string,
): Promise<CheckRolesSuccess | CheckRolesFailure>;

export async function validatePermissions(
  interaction: ChatInputCommandInteraction,
  permissions: Permission[],
  action: string = "moderate",
  targetUser?: User | null,
): Promise<
  CheckRolesSuccessWithMember | CheckRolesSuccess | CheckRolesFailure
> {
  const executorPermissions = getMemberPermissions(
    interaction.client,
    interaction.user.id,
  );

  if (!permissions.some((p) => executorPermissions.includes(p))) {
    logger.warn(
      `Permission denied: User lacked required permissions for ${action}`,
      {
        user: `${interaction.user.username} (${interaction.user.id})`,
        command: interaction.commandName,
      },
    );
    return {
      ok: false,
      reply: INSUFFICIENT_PERMISSIONS(action),
    };
  }

  if (targetUser) {
    // Self moderation check
    if (targetUser.id === interaction.user.id) {
      logger.warn(`Validation failed: User attempted to ${action} themselves`, {
        user: `${interaction.user.username} (${interaction.user.id})`,
        command: interaction.commandName,
      });
      return {
        ok: false,
        reply: SELF_MODERATE(action),
      };
    }

    // Bot moderation check
    if (targetUser.bot) {
      logger.warn(`Validation failed: User attempted to ${action} a bot`, {
        user: `${interaction.user.username} (${interaction.user.id})`,
        command: interaction.commandName,
      });
      return {
        ok: false,
        reply: BOT_MODERATE(action),
      };
    }

    const mainGuild =
      interaction.client.guilds.cache.get(config.guildId) ??
      (await interaction.client.guilds.fetch(config.guildId).catch(() => null));

    if (!mainGuild) {
      logger.error(`Main guild ${config.guildId} not found during validation`, {
        user: `${interaction.user.username} (${interaction.user.id})`,
        command: interaction.commandName,
      });
      return {
        ok: false,
        reply: GENERIC_ISSUE(),
      };
    }

    let targetMember: GuildMember | null = null;
    try {
      targetMember = await mainGuild.members.fetch(targetUser.id);
    } catch {
      // User is not in the guild
    }

    if (targetMember) {
      const executorMember = await mainGuild.members
        .fetch(interaction.user.id)
        .catch(() => null);

      if (!executorMember) {
        logger.warn(
          `Validation failed: Executor not found in main guild for ${action}`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            command: interaction.commandName,
          },
        );
        return {
          ok: false,
          reply: INSUFFICIENT_PERMISSIONS(action),
        };
      }

      const targetHighestRole = targetMember.roles.highest;
      const executorHighestRole = executorMember.roles.highest;

      if (targetHighestRole.position >= executorHighestRole.position) {
        logger.warn(
          `Validation failed: User attempted to ${action} someone with an equal or higher role`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            command: interaction.commandName,
            target: `${targetUser.username} (${targetUser.id})`,
          },
        );
        return {
          ok: false,
          reply: ROLE_ISSUE(action, targetUser.username),
        };
      }

      const botMember = await mainGuild.members.fetch(
        interaction.client.user.id,
      );

      if (targetHighestRole.position >= botMember.roles.highest.position) {
        logger.warn(
          `Validation failed: Bot lacks role hierarchy to ${action} target user`,
          {
            user: `${interaction.user.username} (${interaction.user.id})`,
            command: interaction.commandName,
            target: `${targetUser.username} (${targetUser.id})`,
          },
        );
        return {
          ok: false,
          reply: BOT_ROLE_ISSUE(action, targetUser.username),
        };
      }

      return { ok: true, targetMember };
    }

    return { ok: true, targetMember: null };
  }

  return { ok: true };
}
