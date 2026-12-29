package io.github.mumboteam.grumbot.login;

import io.github.mumboteam.grumbot.api.ApiClient;
import io.github.mumboteam.grumbot.api.DiscordProfile;
import io.github.mumboteam.grumbot.api.WhitelistRequest;
import io.github.mumboteam.grumbot.api.WhitelistResponse;
import io.github.mumboteam.grumbot.moderation.MuteManager;
import io.github.mumboteam.grumbot.text.Messages;
import io.github.mumboteam.grumbot.text.Text;
import io.github.mumboteam.grumbot.util.LuckPermsHook;
import io.github.mumboteam.grumbot.util.PlayerIds;
import org.jetbrains.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

/** Decides whether a player may join, using the Grumbot API with a permission-based fallback. */
public final class LoginService {
    public static final String BYPASS_PERMISSION = "minecraft.bypass.whitelist";
    private static final Logger LOGGER = LoggerFactory.getLogger("Grumbot");

    private final ApiClient api;
    private final MuteManager mutes;
    private final Supplier<String> type;
    /**
     * Replaced at every login and kept after the player leaves: when someone logs in twice, the old
     * session's disconnect comes after the new session's login and would remove the new profile.
     */
    private final Map<UUID, DiscordProfile> discordProfiles = new ConcurrentHashMap<>();

    public LoginService(ApiClient api, MuteManager mutes, Supplier<String> type) {
        this.api = api;
        this.mutes = mutes;
        this.type = type;
    }

    /** The Discord account of a player who has logged in since the server started, if the API sent one. */
    public @Nullable DiscordProfile discordProfile(UUID uuid) {
        return discordProfiles.get(uuid);
    }

    /** Never completes exceptionally. Also loads the player's mute state and Discord account from the API. */
    public CompletableFuture<LoginDecision> check(UUID uuid, String name) {
        LOGGER.info("Pre-login check for {} ({})", name, uuid);

        CompletableFuture<Boolean> bypassCheck = LuckPermsHook.hasPermission(uuid, BYPASS_PERMISSION)
                .exceptionally(error -> {
                    LOGGER.warn("Could not check {} for {}: {}", BYPASS_PERMISSION, name, error.toString());
                    return false;
                });

        return bypassCheck.thenCompose(bypass -> {
            if (bypass) LOGGER.info("Player {} has whitelist bypass permission", name);
            return api.whitelist(new WhitelistRequest(PlayerIds.of(uuid), name, type.get()))
                    .handle((response, error) -> error == null
                            ? decide(uuid, name, bypass, response)
                            : fallback(name, bypass, error));
        });
    }

    private LoginDecision decide(UUID uuid, String name, boolean bypass, WhitelistResponse response) {
        LOGGER.info("Result: {} ({})", response.allowed(), response.kickMessage());
        if (!response.allowed() && !bypass) {
            return LoginDecision.deny(response.kickMessage() != null
                    ? Text.fromJsonOrPlain(response.kickMessage())
                    : Messages.notWhitelisted());
        }
        if (response.muteExpiry() != null) {
            mutes.mute(uuid, response.muteExpiry());
        } else {
            mutes.unmute(uuid);
        }
        if (response.discord() != null) {
            discordProfiles.put(uuid, response.discord());
        } else {
            discordProfiles.remove(uuid);
        }
        LOGGER.info("Whitelist passed for {}", name);
        return LoginDecision.allow();
    }

    private LoginDecision fallback(String name, boolean bypass, Throwable error) {
        LOGGER.warn("API connection failed. Falling back to permission checks: {}", error.toString());
        if (bypass) {
            LOGGER.info("Player {} bypassed the whitelist", name);
            return LoginDecision.allow();
        }
        LOGGER.info("Player {} rejected", name);
        return LoginDecision.deny(Messages.cannotBypassWhitelist());
    }
}
