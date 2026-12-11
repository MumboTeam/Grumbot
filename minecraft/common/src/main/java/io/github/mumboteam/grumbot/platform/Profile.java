package io.github.mumboteam.grumbot.platform;

import java.util.UUID;

/** A player who may be offline. */
public record Profile(UUID uuid, String name) {
}
