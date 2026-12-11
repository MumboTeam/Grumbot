package io.github.mumboteam.grumbot.moderation;

import io.github.mumboteam.grumbot.api.ApiClient;
import io.github.mumboteam.grumbot.api.InfractionRequest;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.platform.Platform;
import io.github.mumboteam.grumbot.platform.Profile;
import io.github.mumboteam.grumbot.redis.IncomingInfraction;
import io.github.mumboteam.grumbot.text.Messages;
import io.github.mumboteam.grumbot.text.Text;
import io.github.mumboteam.grumbot.util.Durations;
import io.github.mumboteam.grumbot.util.PlayerIds;
import org.jetbrains.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

/** Runs moderation actions from commands and from Redis, and applies them to online players. */
public final class ModerationService {
    public static final String FEEDBACK_PERMISSION = "grumbot.feedback";
    private static final Logger LOGGER = LoggerFactory.getLogger("Grumbot");

    private final Platform platform;
    private final ApiClient api;
    private final MuteManager mutes;
    private final Supplier<String> type;

    public ModerationService(Platform platform, ApiClient api, MuteManager mutes, Supplier<String> type) {
        this.platform = platform;
        this.api = api;
        this.mutes = mutes;
        this.type = type;
    }

    /**
     * Logs the infraction with the API, then (on the server thread) applies it to the target if they are
     * online and tells staff. If the API call fails nothing is applied and the moderator is told.
     */
    public CompletableFuture<Void> runCommand(GrumbotPlayer moderator, InfractionAction action, Profile target,
                                              @Nullable Long lengthMillis, String reason) {
        InfractionRequest request = new InfractionRequest(PlayerIds.of(target.uuid()), target.name(),
                PlayerIds.of(moderator.uuid()), type.get(), action.apiName(), lengthMillis, reason);
        String moderatorName = moderator.name();

        return api.logInfraction(request).handle((ok, error) -> {
            platform.runOnServerThread(() -> {
                if (error != null) {
                    LOGGER.error("Failed to log infraction", error);
                    moderator.sendMessage(Messages.apiFailed());
                    return;
                }
                platform.player(target.uuid()).ifPresent(player ->
                        apply(player, action, lengthMillis, reason, moderatorName, false));
                feedback(Messages.feedback(target.name(), action.pastTense(), reason));
            });
            return null;
        });
    }

    /** Applies an infraction that Grumbot published to Redis. May be called from any thread. */
    public void applyRemote(IncomingInfraction infraction) {
        platform.runOnServerThread(() -> {
            InfractionAction action = InfractionAction.fromRedis(infraction.action());
            if (action == null) {
                LOGGER.warn("Unknown infraction action from Redis: {}", infraction.action());
                return;
            }

            platform.onlinePlayers().stream()
                    .filter(player -> PlayerIds.of(player.uuid()).equalsIgnoreCase(infraction.targetUuid()))
                    .findFirst()
                    .ifPresent(player -> apply(player, action, infraction.durationMillis(), infraction.reason(),
                            infraction.moderatorName(), true));

            if (action == InfractionAction.MUTE || action == InfractionAction.UNMUTE
                    || action == InfractionAction.WARN || action == InfractionAction.BAN) {
                String name = infraction.targetName() != null ? infraction.targetName() : infraction.targetUuid();
                feedback(Messages.feedback(name, action.pastTense(), infraction.reason()));
            }
        });
    }

    /**
     * @param remote Redis mutes with no length are permanent; command mutes always have a length
     */
    private void apply(GrumbotPlayer player, InfractionAction action, @Nullable Long lengthMillis, String reason,
                       String moderator, boolean remote) {
        String length = lengthMillis != null ? Durations.format(lengthMillis) : null;
        switch (action) {
            case WARN -> player.sendMessage(Messages.notice("warned", reason, null, moderator));
            case MUTE -> {
                if (lengthMillis != null) {
                    mutes.muteFor(player.uuid(), lengthMillis);
                } else if (remote) {
                    mutes.mute(player.uuid(), MuteManager.PERMANENT);
                }
                player.sendMessage(Messages.notice("muted", reason, length, moderator));
            }
            case BAN, TEMPBAN -> player.kick(Messages.notice("banned", reason, length, moderator));
            case UNMUTE -> mutes.unmute(player.uuid());
            case VERBAL, UNBAN -> {
            }
        }
    }

    private void feedback(Text message) {
        for (GrumbotPlayer player : platform.onlinePlayers()) {
            if (player.hasPermission(FEEDBACK_PERMISSION)) player.sendMessage(message);
        }
        LOGGER.info(message.plain());
    }
}
