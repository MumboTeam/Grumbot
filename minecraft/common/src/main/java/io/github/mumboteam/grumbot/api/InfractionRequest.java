package io.github.mumboteam.grumbot.api;

import org.jetbrains.annotations.Nullable;

/**
 * Body of {@code POST mc/infractions}. Component order is the JSON field order - do not reorder.
 *
 * @param action capitalised API action name, e.g. {@code Mute}
 * @param length duration in millis; omitted from the JSON when {@code null}
 */
public record InfractionRequest(String playerId, String playerName, String moderatorId, String type, String action,
                                @Nullable Long length, String reason) {
}
