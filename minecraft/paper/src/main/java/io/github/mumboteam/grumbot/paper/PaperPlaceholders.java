package io.github.mumboteam.grumbot.paper;

import io.github.mumboteam.grumbot.Grumbot;
import io.github.mumboteam.grumbot.api.DiscordProfile;
import io.github.mumboteam.grumbot.util.LuckPermsHook;
import me.clip.placeholderapi.expansion.PlaceholderExpansion;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.minimessage.MiniMessage;
import org.bukkit.OfflinePlayer;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * PlaceholderAPI placeholders for chat and tab list plugins that read MiniMessage, such as Carbon and TAB.
 * Only load this class if PlaceholderAPI is installed.
 *
 * <p>{@code %grumbot_style%} goes right before the player's name. It opens a tag for their toned down
 * Discord role colour (or gradient) and one for hover text with their Discord name and UUID. Players with a LuckPerms prefix
 * (staff) only get the hover text. The tags are left open, so the format has to reset after the name.
 */
final class PaperPlaceholders extends PlaceholderExpansion {
    private final Grumbot grumbot;
    private final String version;

    PaperPlaceholders(Grumbot grumbot, String version) {
        this.grumbot = grumbot;
        this.version = version;
    }

    @Override
    public @NotNull String getIdentifier() {
        return Grumbot.ID;
    }

    @Override
    public @NotNull String getAuthor() {
        return "MumboTeam";
    }

    @Override
    public @NotNull String getVersion() {
        return version;
    }

    /** Stay registered when PlaceholderAPI reloads. */
    @Override
    public boolean persist() {
        return true;
    }

    /** May be called from any thread. */
    @Override
    public @Nullable String onRequest(@Nullable OfflinePlayer player, @NotNull String params) {
        if (!params.equalsIgnoreCase("style")) return null;
        if (player == null) return "";
        DiscordProfile discord = grumbot.discordProfile(player.getUniqueId());
        if (discord == null) return "";
        return style(player.getUniqueId(), discord, !LuckPermsHook.hasPrefix(player.getUniqueId()));
    }

    static String style(UUID uuid, DiscordProfile discord, boolean colored) {
        StringBuilder tags = new StringBuilder();
        List<Integer> colors = discord.nameColors();
        if (colored && !colors.isEmpty()) {
            String hex = colors.stream().map(color -> String.format("#%06X", color)).collect(Collectors.joining(":"));
            tags.append(colors.size() == 1 ? "<" + hex + ">" : "<gradient:" + hex + ">");
        }
        String label = discord.label();
        if (label != null) {
            tags.append("<hover:show_text:'").append(quoted(label))
                    .append("<newline><gray>").append(uuid).append("'>");
        }
        return tags.toString();
    }

    /** Escapes text twice: so its tags aren't parsed, then so it can't end the quoted argument it's put in. */
    private static String quoted(String text) {
        return MiniMessage.miniMessage().serialize(Component.text(text))
                .replace("\\", "\\\\")
                .replace("'", "\\'");
    }
}
