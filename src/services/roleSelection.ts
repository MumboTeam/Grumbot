import {
  ActionRowBuilder,
  EmbedBuilder,
  Guild,
  GuildMember,
  MessageFlags,
  StringSelectMenuBuilder,
  StringSelectMenuInteraction,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import config from "../config.js";
import { CUSTOM_ISSUE, GENERIC_ISSUE } from "../templates/errors.js";
import { logger } from "../utils/logger.js";

/** Custom ID of the public role selection dropdown */
export const ROLE_SELECTION_CUSTOM_ID = "roleSelection:roles";

/** Custom ID of the premium role selection dropdown */
export const PREMIUM_ROLE_SELECTION_CUSTOM_ID = "roleSelection:premiumRoles";

/** Value of the option that clears the user's current role */
const NONE_OPTION_VALUE = "None";

interface RoleOption {
  id: string;
  emoji: string;
}

function hasPremiumRequirementRole(member: GuildMember): boolean {
  return config.role_selection.premium_requirement_roles.some((roleId) =>
    member.roles.cache.has(roleId),
  );
}

/**
 * Builds the dropdown menu for one of the role lists.
 * Roles that no longer exist in the guild are skipped.
 */
export function buildRoleSelectMenu(
  guild: Guild,
  customId: string,
  roles: RoleOption[],
): StringSelectMenuBuilder {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder("Select a role...")
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel("None")
        .setValue(NONE_OPTION_VALUE)
        .setEmoji("🚫"),
    );

  for (const role of roles) {
    const discordRole = guild.roles.cache.get(role.id);
    if (!discordRole) {
      logger.warn(`Role selection: could not find role ${role.id}`, {
        guild: guild.id,
      });
      continue;
    }

    const option = new StringSelectMenuOptionBuilder()
      .setLabel(discordRole.name)
      .setValue(role.id);

    if (role.emoji) {
      option.setEmoji(role.emoji);
    }

    menu.addOptions(option);
  }

  return menu;
}

/**
 * Builds the two messages sent by the /createroleselection command:
 * the public "Spoon jar" and the premium "Spork jar".
 */
export function buildRoleSelectionMessages(guild: Guild) {
  const spoonJar = {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          "# Spoon jar\nWelcome to the Mumbo Jumbo discord! We have more than enough spoons for everyone. So, please feel free to pick your favorite!",
        ),
    ],
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        buildRoleSelectMenu(
          guild,
          ROLE_SELECTION_CUSTOM_ID,
          config.role_selection.roles,
        ),
      ),
    ],
  };

  const sporkJar = {
    embeds: [
      new EmbedBuilder()
        .setColor(parseInt(config.colors.alert))
        .setDescription(
          "# Spork jar\nThese *exclusive* gradient roles are only available to Server Boosters, Event Winners, and members who have reached level 100. If you want to pick one, please consider boosting the server!",
        ),
    ],
    components: [
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        buildRoleSelectMenu(
          guild,
          PREMIUM_ROLE_SELECTION_CUSTOM_ID,
          config.role_selection.premium_roles,
        ),
      ),
    ],
  };

  return { spoonJar, sporkJar };
}

/**
 * Handles a selection from either role dropdown.
 * Removes any role the user currently holds from the selection lists, then
 * assigns the newly selected one (or none, if "None" was chosen).
 */
export async function handleRoleSelection(
  interaction: StringSelectMenuInteraction,
): Promise<void> {
  if (!interaction.inCachedGuild()) return;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const isPremium =
      interaction.customId === PREMIUM_ROLE_SELECTION_CUSTOM_ID;
    const allRoles = [
      ...config.role_selection.roles,
      ...config.role_selection.premium_roles,
    ];

    // The premium list is only available to members with a requirement role
    if (isPremium && !hasPremiumRequirementRole(interaction.member)) {
      await interaction.followUp({
        embeds: [
          new EmbedBuilder()
            .setColor(parseInt(config.colors.alert))
            .setDescription(
              "# Oops...\nYou're not currently able to select roles from this list. If you want them, please consider boosting the server!",
            ),
        ],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Remove any role the user holds that belongs to either selection list
    const allRoleIds = allRoles.map((role) => role.id);
    const rolesToRemove = interaction.member.roles.cache.filter((role) =>
      allRoleIds.includes(role.id),
    );
    if (rolesToRemove.size > 0) {
      await interaction.member.roles.remove(rolesToRemove);
    }

    const selected = interaction.values[0];

    if (selected === NONE_OPTION_VALUE) {
      await interaction.followUp({
        embeds: [
          new EmbedBuilder()
            .setColor(parseInt(config.colors.primary))
            .setDescription(
              "# Role removed\nYou have chosen to remove your role.",
            ),
        ],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const role = interaction.guild.roles.cache.get(selected);
    if (!role) {
      await interaction.followUp(CUSTOM_ISSUE("That role no longer exists."));
      return;
    }

    await interaction.member.roles.add(role);

    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor(role.color || parseInt(config.colors.primary))
          .setDescription(`# Role selected\nYou have chosen **${role.name}**!`),
      ],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    logger.error("Role selection failed:", error);
    await interaction.followUp(GENERIC_ISSUE());
  }
}

/**
 * Removes premium roles from a member who no longer has any premium
 * requirement role. Called whenever a member's roles change.
 */
export async function removePremiumRoles(member: GuildMember): Promise<void> {
  if (hasPremiumRequirementRole(member)) return;

  const premiumRoleIds = config.role_selection.premium_roles.map(
    (role) => role.id,
  );
  const rolesToRemove = member.roles.cache.filter((role) =>
    premiumRoleIds.includes(role.id),
  );

  if (rolesToRemove.size > 0) {
    await member.roles.remove(rolesToRemove);
  }
}
