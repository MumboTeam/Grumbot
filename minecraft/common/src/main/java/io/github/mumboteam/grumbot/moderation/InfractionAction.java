package io.github.mumboteam.grumbot.moderation;

import org.jetbrains.annotations.Nullable;

import java.util.Locale;

/** A moderation action, with the names it goes by in commands, the API and Redis. */
public enum InfractionAction {
    VERBAL("verbal", "Verbal", false, "verbally warned", "Verbally warn a player"),
    WARN("warn", "Warn", false, "warned", "Warn a player"),
    MUTE("mute", "Mute", true, "muted", "Mute a player"),
    BAN("ban", "Ban", false, "banned", "Ban a player"),
    /** A ban with a length; the API only knows "Ban". */
    TEMPBAN("tempban", "Ban", true, "banned", "Temporarily ban a player"),
    UNMUTE("unmute", "Unmute", false, "unmuted", "Unmute a player"),
    UNBAN("unban", "Unban", false, "unbanned", "Unban a player");

    private final String command;
    private final String apiName;
    private final boolean needsLength;
    private final String pastTense;
    private final String description;

    InfractionAction(String command, String apiName, boolean needsLength, String pastTense, String description) {
        this.command = command;
        this.apiName = apiName;
        this.needsLength = needsLength;
        this.pastTense = pastTense;
        this.description = description;
    }

    /** Command name, also used in the permission node {@code grumbot.commands.<command>}. */
    public String command() {
        return command;
    }

    /** The {@code action} sent to {@code POST mc/infractions}. */
    public String apiName() {
        return apiName;
    }

    public boolean needsLength() {
        return needsLength;
    }

    public String pastTense() {
        return pastTense;
    }

    /** Command help text. */
    public String description() {
        return description;
    }

    public String permission() {
        return "grumbot.commands." + command;
    }

    /** Maps a Redis {@code action} (already lower-cased) to an action; {@code null} if unknown. */
    public static @Nullable InfractionAction fromRedis(String action) {
        return switch (action.toLowerCase(Locale.ROOT)) {
            case "verbal" -> VERBAL;
            case "warn" -> WARN;
            case "mute" -> MUTE;
            case "ban" -> BAN;
            case "unmute" -> UNMUTE;
            case "unban" -> UNBAN;
            default -> null;
        };
    }
}
