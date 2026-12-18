package io.github.mumboteam.grumbot.command;

import com.mojang.brigadier.Command;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.builder.ArgumentBuilder;
import com.mojang.brigadier.builder.LiteralArgumentBuilder;
import com.mojang.brigadier.builder.RequiredArgumentBuilder;
import com.mojang.brigadier.context.CommandContext;
import com.mojang.brigadier.suggestion.SuggestionProvider;
import io.github.mumboteam.grumbot.moderation.InfractionAction;
import io.github.mumboteam.grumbot.moderation.ModerationService;
import io.github.mumboteam.grumbot.platform.Actor;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.platform.Platform;
import io.github.mumboteam.grumbot.platform.Profile;
import io.github.mumboteam.grumbot.text.Messages;
import io.github.mumboteam.grumbot.util.Durations;

import java.util.EnumMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;

/**
 * The moderation commands, defined once. Fabric and Paper both use Brigadier, so each platform only
 * supplies its command source type {@code S}, how to turn it into an {@link Actor} and the
 * {@link CommandTypes} it accepts. Only string arguments are used, so vanilla and Bedrock (Geyser)
 * clients understand the tree.
 */
public final class GrumbotCommands<S> {
    private static final String PLAYER = "Player";
    private static final String LENGTH = "Length";
    private static final String REASON = "Reason";

    private final Platform platform;
    private final ModerationService moderation;
    private final Function<S, Actor> actor;
    private final CommandTypes types;

    public GrumbotCommands(Platform platform, ModerationService moderation, Function<S, Actor> actor, CommandTypes types) {
        this.platform = platform;
        this.moderation = moderation;
        this.actor = actor;
        this.types = types;
    }

    /** {@code /verbal /warn /mute /ban /tempban /unmute /unban}, in that order. */
    public Map<InfractionAction, LiteralArgumentBuilder<S>> build() {
        Map<InfractionAction, LiteralArgumentBuilder<S>> commands = new EnumMap<>(InfractionAction.class);
        for (InfractionAction action : InfractionAction.values()) {
            commands.put(action, command(action));
        }
        return commands;
    }

    private LiteralArgumentBuilder<S> command(InfractionAction action) {
        ArgumentBuilder<S, ?> reason = RequiredArgumentBuilder.<S, String>argument(REASON, types.greedyString())
                .executes(ctx -> execute(ctx, action));
        ArgumentBuilder<S, ?> afterPlayer = action.needsLength()
                ? RequiredArgumentBuilder.<S, String>argument(LENGTH, types.word()).then(reason)
                : reason;

        return LiteralArgumentBuilder.<S>literal(action.command())
                .requires(types.adapter().requirement(action.permission(), source -> actor.apply(source).hasPermission(action.permission())))
                .then(RequiredArgumentBuilder.<S, String>argument(PLAYER, types.word())
                        .suggests(types.adapter().suggestions(onlinePlayerNames()))
                        .then(afterPlayer));
    }

    private int execute(CommandContext<S> ctx, InfractionAction action) {
        Actor source = actor.apply(ctx.getSource());
        Optional<GrumbotPlayer> moderator = source.asPlayer();
        if (moderator.isEmpty()) {
            source.sendMessage(Messages.onlyPlayers());
            return 0;
        }

        Long length = null;
        if (action.needsLength()) {
            String input = StringArgumentType.getString(ctx, LENGTH);
            try {
                length = Durations.parse(input.toLowerCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                source.sendMessage(Messages.invalidLength(input));
                return 0;
            }
        }

        String targetName = StringArgumentType.getString(ctx, PLAYER);
        String reason = StringArgumentType.getString(ctx, REASON);
        Long finalLength = length;
        resolve(targetName).thenAccept(target -> {
            if (target.isEmpty()) {
                platform.runOnServerThread(() -> source.sendMessage(Messages.unknownPlayer(targetName)));
                return;
            }
            moderation.runCommand(moderator.get(), action, target.get(), finalLength, reason);
        });
        return Command.SINGLE_SUCCESS;
    }

    /** Online players first (covers Bedrock players), then the platform's offline lookup. */
    private CompletableFuture<Optional<Profile>> resolve(String name) {
        Optional<Profile> online = platform.onlinePlayers().stream()
                .filter(player -> player.name().equalsIgnoreCase(name))
                .findFirst()
                .map(player -> new Profile(player.uuid(), player.name()));
        if (online.isPresent()) return CompletableFuture.completedFuture(online);
        return platform.resolveProfile(name).exceptionally(error -> Optional.empty());
    }

    private SuggestionProvider<S> onlinePlayerNames() {
        return (ctx, builder) -> {
            String remaining = builder.getRemainingLowerCase();
            for (GrumbotPlayer player : platform.onlinePlayers()) {
                if (player.name().toLowerCase(Locale.ROOT).startsWith(remaining)) builder.suggest(player.name());
            }
            return builder.buildFuture();
        };
    }
}
