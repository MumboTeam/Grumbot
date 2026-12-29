package io.github.mumboteam.grumbot;

import io.github.mumboteam.grumbot.api.ApiClient;
import io.github.mumboteam.grumbot.api.DiscordProfile;
import io.github.mumboteam.grumbot.command.GrumbotCommands;
import io.github.mumboteam.grumbot.command.CommandTypes;
import io.github.mumboteam.grumbot.config.ConfigManager;
import io.github.mumboteam.grumbot.config.GrumbotConfig;
import io.github.mumboteam.grumbot.login.LoginDecision;
import io.github.mumboteam.grumbot.login.LoginService;
import io.github.mumboteam.grumbot.moderation.ModerationService;
import io.github.mumboteam.grumbot.moderation.MuteManager;
import io.github.mumboteam.grumbot.platform.Actor;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.platform.Platform;
import io.github.mumboteam.grumbot.redis.RedisInfractionListener;
import io.github.mumboteam.grumbot.text.Messages;
import org.jetbrains.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;

/**
 * The platform-independent core. Adapters construct it as early as possible (it loads the config),
 * call {@link #start()} once the server is running and {@link #stop()} on shutdown, and forward
 * logins, chat and commands to it.
 */
public final class Grumbot {
    public static final String ID = "grumbot";
    public static final Logger LOGGER = LoggerFactory.getLogger("Grumbot");

    private final Platform platform;
    private final GrumbotConfig config;
    private final MuteManager mutes = new MuteManager();
    private final ModerationService moderation;
    private final LoginService login;
    private final RedisInfractionListener redis;

    public Grumbot(Platform platform, String version) {
        this.platform = platform;
        this.config = ConfigManager.load(platform.configFile());
        LOGGER.info("Initialising Grumbot {} on {} {}", version, platform.name(), platform.minecraftVersion());

        ApiClient api = new ApiClient(this::config);
        this.moderation = new ModerationService(platform, api, mutes, () -> config.type());
        this.login = new LoginService(api, mutes, () -> config.type());
        this.redis = new RedisInfractionListener(this::config, moderation::applyRemote);

        LOGGER.info("Connecting to API at: {}", config.apiUri());
        api.healthCheck().whenComplete((ok, error) -> {
            if (error == null) {
                LOGGER.info("Successfully connected to Grumbot API!");
            } else {
                LOGGER.warn("Failed to connect to Grumbot API: {}", error.getMessage());
                LOGGER.warn("Moderation commands and whitelist will fail, is the API running?");
            }
        });
    }

    /** Starts listening for infractions from Redis. */
    public void start() {
        redis.start();
    }

    public void stop() {
        redis.stop();
    }

    public GrumbotConfig config() {
        return config;
    }

    /** Whitelist check for a joining player. Never completes exceptionally; may block for up to ~5 s. */
    public CompletableFuture<LoginDecision> onLogin(UUID uuid, String name) {
        return login.check(uuid, name);
    }

    /** The player's Discord account, or {@code null} if unknown. Safe to call from any thread. */
    public @Nullable DiscordProfile discordProfile(UUID uuid) {
        return login.discordProfile(uuid);
    }

    /**
     * Call before a player's chat message (or message command) goes through.
     *
     * @return {@code true} if the player is muted and the message must be blocked (they have been told)
     */
    public boolean blockIfMuted(GrumbotPlayer player) {
        if (!mutes.isMuted(player.uuid())) return false;
        player.sendMessage(Messages.muted());
        return true;
    }

    /** Whether a command line is a message command that mutes block (see {@code mutedCommands} in the config). */
    public boolean isMutedCommand(String commandLine) {
        return config.isMutedCommand(commandLine);
    }

    public <S> GrumbotCommands<S> commands(Function<S, Actor> actor) {
        return commands(actor, CommandTypes.BRIGADIER);
    }

    public <S> GrumbotCommands<S> commands(Function<S, Actor> actor, CommandTypes types) {
        return new GrumbotCommands<>(platform, moderation, actor, types);
    }
}
