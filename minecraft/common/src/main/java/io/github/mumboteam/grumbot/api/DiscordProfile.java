package io.github.mumboteam.grumbot.api;

import org.jetbrains.annotations.Nullable;

import java.util.List;
import java.util.Objects;

/**
 * The Discord account linked to a player, from the whitelist response.
 *
 * @param displayName server nickname, or the account's display name if they have none
 * @param colors      RGB colours of their highest coloured role: one, or several for a gradient. Empty if they have none
 */
public record DiscordProfile(@Nullable String displayName, @Nullable String username, @Nullable List<Integer> colors) {
    /** The light grey that role colours are mixed into. */
    private static final int BASE_COLOR = 0xDDDDDD;
    /** How much of the role colour is kept, in percent. */
    private static final int ROLE_COLOR_PERCENT = 35;

    /** The role colours toned down towards light grey. Empty if they have no coloured role, several for a gradient. */
    public List<Integer> nameColors() {
        if (colors == null) return List.of();
        return colors.stream().filter(Objects::nonNull).map(DiscordProfile::toneDown).toList();
    }

    private static int toneDown(int color) {
        return mix(color, 16) << 16 | mix(color, 8) << 8 | mix(color, 0);
    }

    private static int mix(int color, int shift) {
        int role = color >> shift & 0xFF;
        int base = BASE_COLOR >> shift & 0xFF;
        return Math.round((role * ROLE_COLOR_PERCENT + base * (100 - ROLE_COLOR_PERCENT)) / 100f);
    }

    /**
     * Hover text for the player's name, e.g. {@code Joe (@joegaming)}, or {@code null} if there's no name.
     * This is text the player chose, so never parse it as formatting.
     */
    public @Nullable String label() {
        String name = clean(displayName);
        String handle = clean(username);
        if (handle.isEmpty()) return name.isEmpty() ? null : name;
        if (name.isEmpty() || name.equals(handle)) return "@" + handle;
        return name + " (@" + handle + ")";
    }

    /** Removes control characters and the section sign, which starts a legacy colour code. */
    private static String clean(@Nullable String text) {
        return text == null ? "" : text.replaceAll("[\\p{Cntrl}\u00A7]", "").strip();
    }
}
