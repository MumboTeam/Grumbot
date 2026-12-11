package io.github.mumboteam.grumbot.text;

import io.github.mumboteam.grumbot.text.Text.Color;
import org.jetbrains.annotations.Nullable;

/** Every player-facing message, in one place. */
public final class Messages {
    private Messages() {
    }

    /** "You have been muted!" notice, shown in chat or as the kick screen. */
    public static Text notice(String pastTense, @Nullable String reason, @Nullable String length, @Nullable String moderator) {
        Text text = Text.literal("You have been " + pastTense + "!\n\n").color(Color.RED).bold(true);
        if (reason != null) text = text.append(Text.literal("Reason: " + reason).color(Color.YELLOW).bold(false));
        if (length != null) text = text.append(Text.literal("\nExpires in: " + length).color(Color.YELLOW).bold(false));
        if (moderator != null) text = text.append(Text.literal("\n\nBy: " + moderator).color(Color.GRAY).bold(false));
        return text;
    }

    /** Staff broadcast, e.g. "Steve has been muted | spam". */
    public static Text feedback(String target, String pastTense, String reason) {
        return Text.literal(target + " has been " + pastTense + " | " + reason).color(Color.GREEN);
    }

    public static Text apiFailed() {
        return Text.literal("✖ API failed — no action was taken.").color(Color.RED);
    }

    public static Text muted() {
        return Text.literal("You are muted!").color(Color.RED);
    }

    public static Text notWhitelisted() {
        return Text.literal("You are not whitelisted.");
    }

    public static Text cannotBypassWhitelist() {
        return Text.literal("You cannot bypass the whitelist\nIf you believe this is an error, please contact a staff member")
                .color(Color.RED);
    }

    public static Text onlyPlayers() {
        return Text.literal("Only players can use this command.").color(Color.RED);
    }

    public static Text invalidLength(String length) {
        return Text.literal("Invalid length '" + length + "'. Use e.g. 30m, 12h, 7d or 1d12h.").color(Color.RED);
    }

    public static Text unknownPlayer(String name) {
        return Text.literal("Unknown player: " + name).color(Color.RED);
    }
}
