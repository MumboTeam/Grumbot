package io.github.mumboteam.grumbot.util;

import org.geysermc.floodgate.api.FloodgateApi;
import org.geysermc.floodgate.api.player.FloodgatePlayer;

import java.util.UUID;

/**
 * The player ID the Grumbot API knows a player by: a dashless Java UUID, the linked Java UUID for linked
 * Bedrock players, or the XUID for unlinked Bedrock players. Works with or without Floodgate installed.
 */
public final class PlayerIds {
    private static final boolean FLOODGATE_PRESENT = classExists("org.geysermc.floodgate.api.FloodgateApi");

    private PlayerIds() {
    }

    public static String of(UUID uuid) {
        if (!FLOODGATE_PRESENT) return dashless(uuid);
        FloodgateApi api = FloodgateApi.getInstance();
        if (api != null && api.isFloodgatePlayer(uuid)) {
            FloodgatePlayer player = api.getPlayer(uuid);
            return player.isLinked() ? dashless(player.getCorrectUniqueId()) : player.getXuid();
        }
        return dashless(uuid);
    }

    private static String dashless(UUID uuid) {
        return uuid.toString().replace("-", "");
    }

    private static boolean classExists(String name) {
        try {
            Class.forName(name, false, PlayerIds.class.getClassLoader());
            return true;
        } catch (ClassNotFoundException | LinkageError e) {
            return false;
        }
    }
}
