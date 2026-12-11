package io.github.mumboteam.grumbot.moderation;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** In-memory mutes, keyed by the player's real UUID. Thread-safe (logins and Paper chat are async). */
public final class MuteManager {
    public static final long PERMANENT = -1;

    private final Map<UUID, Long> mutes = new ConcurrentHashMap<>();

    /** @param expiry epoch millis, or {@link #PERMANENT} */
    public void mute(UUID uuid, long expiry) {
        mutes.put(uuid, expiry);
    }

    public void muteFor(UUID uuid, long durationMillis) {
        long now = System.currentTimeMillis();
        // A length so long it overflows is treated as permanent
        mute(uuid, durationMillis > Long.MAX_VALUE - now ? PERMANENT : now + durationMillis);
    }

    public void unmute(UUID uuid) {
        mutes.remove(uuid);
    }

    /** Whether the player is muted right now. Expired mutes are removed. */
    public boolean isMuted(UUID uuid) {
        Long expiry = mutes.get(uuid);
        if (expiry == null) return false;
        if (expiry == PERMANENT || expiry > System.currentTimeMillis()) return true;
        mutes.remove(uuid, expiry);
        return false;
    }
}
