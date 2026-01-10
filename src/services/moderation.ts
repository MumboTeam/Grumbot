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
} from "../templates/errors.js";

export type CheckRolesResult =
  | { ok: true; targetMember: GuildMember }
  | { ok: false; reply: InteractionReplyOptions };

/**
 * Validates whether a moderation action can be performed by an executor on a target user within a guild.
 * Checks for:
 * 1. Self-moderation (executor cannot moderate themselves).
 * 2. Bot moderation (target cannot be a bot).
 * 3. Role hierarchy (executor must have a higher role than the target).
 * 4. Bot role hierarchy (bot must have a higher role than the target).
 *
 * @param interaction - The command interaction.
 * @param targetUser - The user being targeted by the action.
 * @param action - A string describing the action (e.g., "ban", "kick") used in error messages. Defaults to "moderate".
 * @returns A promise resolving to a `CheckRolesResult` which either contains the target guild member on success, or an error reply option on failure.
 */
export async function checkRoles(
  interaction: ChatInputCommandInteraction,
  targetUser: User,
  action: string = "moderate"
): Promise<CheckRolesResult> {
  // Self moderation check
  if (targetUser.id === interaction.user.id) {
    return {
      ok: false,
      reply: SELF_MODERATE(action),
    };
  }

  // Bot moderation check
  if (targetUser.bot) {
    return {
      ok: false,
      reply: BOT_MODERATE(action),
    };
  }

  const targetMember = await interaction.guild!.members.fetch(targetUser.id);
  const executorMember = interaction.member as GuildMember;

  const targetHighestRole = targetMember.roles.highest;
  const executorHighestRole = executorMember.roles.highest;

  if (targetHighestRole.position >= executorHighestRole.position) {
    return {
      ok: false,
      reply: ROLE_ISSUE(action, targetUser.username),
    };
  }

  const botMember = await interaction.guild!.members.fetch(
    interaction.client.user.id
  );

  if (targetHighestRole.position >= botMember.roles.highest.position) {
    return {
      ok: false,
      reply: BOT_ROLE_ISSUE(action, targetUser.username),
    };
  }

  return { ok: true, targetMember };
}
