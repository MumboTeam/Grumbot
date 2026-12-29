package io.github.mumboteam.grumbot.api;

import org.jetbrains.annotations.Nullable;

/**
 * Response of {@code POST mc/whitelist}.
 *
 * @param kickMessage JSON text component, or plain text if it doesn't parse
 * @param muteExpiry  epoch millis the player is muted until, {@code -1} for permanent, {@code null} if not muted
 * @param discord     their Discord account; {@code null} if not allowed, or if the API is too old to send it
 */
public record WhitelistResponse(boolean allowed, @Nullable String kickMessage, @Nullable Long muteExpiry,
                                @Nullable DiscordProfile discord) {
}
