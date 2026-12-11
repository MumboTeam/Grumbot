package io.github.mumboteam.grumbot.redis;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import org.jetbrains.annotations.Nullable;

import java.util.Locale;

/**
 * An infraction published to Redis by Grumbot.
 *
 * @param targetUuid     player ID as produced by {@code PlayerIds}, compared case-insensitively
 * @param action         lower-case, trimmed
 * @param durationMillis {@code null} for no duration (a permanent mute)
 */
public record IncomingInfraction(
        String channel,
        String targetUuid,
        @Nullable String targetName,
        String moderatorName,
        String action,
        String reason,
        @Nullable Long durationMillis
) {
    public static String channelFor(String type) {
        return type.toLowerCase(Locale.ROOT) + ":infractions";
    }

    /** @return the infraction, or {@code null} if the message is malformed */
    public static @Nullable IncomingInfraction parse(String channel, String message) {
        try {
            JsonObject json = JsonParser.parseString(message).getAsJsonObject();
            String targetUuid = requiredString(json, "targetUuid");
            String targetName = requiredString(json, "targetName");
            String moderatorName = requiredString(json, "moderatorName");
            String action = requiredString(json, "action");
            String reason = optionalString(json, "reason");
            Long duration = optionalLong(json, "duration");

            if (targetUuid == null || moderatorName == null || action == null) {
                return null;
            }
            return new IncomingInfraction(channel, targetUuid, targetName, moderatorName,
                    action.trim().toLowerCase(Locale.ROOT), reason == null ? "" : reason, duration);
        } catch (Exception ignored) {
            return null;
        }
    }

    private static @Nullable String requiredString(JsonObject json, String key) {
        String value = optionalString(json, key);
        return value == null || value.isBlank() ? null : value;
    }

    private static @Nullable String optionalString(JsonObject json, String key) {
        if (!json.has(key) || json.get(key).isJsonNull()) return null;
        return json.get(key).getAsString();
    }

    private static @Nullable Long optionalLong(JsonObject json, String key) {
        if (!json.has(key) || json.get(key).isJsonNull()) return null;
        return json.get(key).getAsLong();
    }
}
