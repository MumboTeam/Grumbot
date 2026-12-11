package io.github.mumboteam.grumbot.api;

/** Body of {@code POST mc/whitelist}. Component order is the JSON field order - do not reorder. */
public record WhitelistRequest(String uuid, String name, String type) {
}
