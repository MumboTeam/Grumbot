package io.github.mumboteam.grumbot.platform;

import java.nio.file.Path;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * Everything the core needs from the server, implemented once per platform (Fabric, Paper, Velocity).
 * Keep this small: add a method here only when the core genuinely needs it.
 */
public interface Platform {
    /** Human-readable platform name, e.g. "Fabric", "Paper" or "Velocity". */
    String name();

    String minecraftVersion();

    /** Location of grumbot.json. Existing servers rely on this path, so don't move it. */
    Path configFile();

    /** Only call from the server thread. */
    Collection<? extends GrumbotPlayer> onlinePlayers();

    /** Only call from the server thread. */
    default Optional<? extends GrumbotPlayer> player(UUID uuid) {
        return onlinePlayers().stream().filter(player -> player.uuid().equals(uuid)).findFirst();
    }

    /** Looks up an offline player by name (user cache, then Mojang). May complete on any thread. */
    CompletableFuture<Optional<Profile>> resolveProfile(String name);

    void runOnServerThread(Runnable task);
}
