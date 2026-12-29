package io.github.mumboteam.grumbot.fabric;

import eu.pb4.placeholders.api.PlaceholderResult;
import eu.pb4.placeholders.api.Placeholders;
import eu.pb4.placeholders.api.ServerPlaceholderContext;
import eu.pb4.placeholders.api.node.parent.GradientNode;
import io.github.mumboteam.grumbot.Grumbot;
import io.github.mumboteam.grumbot.api.DiscordProfile;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.HoverEvent;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.TextColor;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerPlayer;

import java.util.List;

/**
 * Placeholders for Styled Chat's {@code display_name}. Only load this class if Placeholder API is installed.
 *
 * <ul>
 * <li>{@code %grumbot:name%}: the player's name in their toned down Discord role colour, with their
 * Discord name and UUID as hover text
 * <li>{@code %grumbot:name_hover%}: only the hover text, for styles with their own colour
 * </ul>
 */
final class FabricPlaceholders {
    private FabricPlaceholders() {
    }

    static void register(Grumbot grumbot) {
        Placeholders.registerServer(id("name"), (context, argument) -> name(grumbot, context, true));
        Placeholders.registerServer(id("name_hover"), (context, argument) -> name(grumbot, context, false));
    }

    private static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(Grumbot.ID, path);
    }

    private static PlaceholderResult name(Grumbot grumbot, ServerPlaceholderContext context, boolean colored) {
        ServerPlayer player = context.serverPlayer();
        if (player == null) return PlaceholderResult.invalid("No player!");

        // While Styled Chat is building a display name, this returns the vanilla one rather than recursing
        MutableComponent name = player.getDisplayName().copy();
        DiscordProfile discord = grumbot.discordProfile(player.getUUID());
        if (discord == null) return PlaceholderResult.value(name);

        String label = discord.label();
        if (label != null) {
            // This replaces the vanilla hover text, which shows the UUID
            Component hover = Component.literal(label + "\n")
                    .append(Component.literal(player.getStringUUID()).withStyle(ChatFormatting.GRAY));
            name.withStyle(style -> style.withHoverEvent(new HoverEvent.ShowText(hover)));
        }
        return PlaceholderResult.value(colored ? color(name, discord.nameColors()) : name);
    }

    /** Keeps any colour the name already has, e.g. from a scoreboard team. */
    private static Component color(MutableComponent name, List<Integer> colors) {
        if (colors.isEmpty() || name.getStyle().getColor() != null) return name;
        if (colors.size() == 1) return name.withStyle(style -> style.withColor(colors.getFirst().intValue()));
        return GradientNode.apply(name, GradientNode.GradientProvider.colors(
                colors.stream().map(TextColor::fromRgb).toList()));
    }
}
