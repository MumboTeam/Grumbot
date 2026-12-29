package io.github.mumboteam.grumbot.fabric;

import com.mojang.authlib.GameProfile;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.suggestion.SuggestionProvider;
import io.github.mumboteam.grumbot.Grumbot;
import io.github.mumboteam.grumbot.command.CommandTypes;
import io.github.mumboteam.grumbot.fabric.mixin.LoginProfileAccessor;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.message.v1.ServerMessageEvents;
import net.fabricmc.fabric.api.networking.v1.ServerLoginConnectionEvents;
import net.fabricmc.fabric.api.permission.v1.PermissionPredicates;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.server.level.ServerPlayer;

import java.util.function.Predicate;

/** Fabric entrypoint: wires Fabric API events into the platform-independent core. */
public final class GrumbotFabric implements DedicatedServerModInitializer {
    private static Grumbot grumbot;

    @Override
    public void onInitializeServer() {
        String version = FabricLoader.getInstance().getModContainer(Grumbot.ID)
                .orElseThrow().getMetadata().getVersion().getFriendlyString();
        FabricPlatform platform = new FabricPlatform();
        grumbot = new Grumbot(platform, version);
        if (FabricLoader.getInstance().isModLoaded("placeholder-api")) FabricPlaceholders.register(grumbot);

        ServerLifecycleEvents.SERVER_STARTED.register(server -> {
            platform.attach(server);
            grumbot.start();
        });
        ServerLifecycleEvents.SERVER_STOPPING.register(server -> grumbot.stop());

        // Whitelist: hold the login until the API has answered
        ServerLoginConnectionEvents.QUERY_START.register((handler, server, sender, sync) -> {
            GameProfile profile = ((LoginProfileAccessor) handler).grumbot$getAuthenticatedProfile();
            sync.waitFor(grumbot.onLogin(profile.id(), profile.name()).thenAccept(decision -> {
                if (!decision.allowed()) handler.disconnect(FabricText.toComponent(decision.kickMessage()));
            }));
        });

        // Mutes: chat, /me and /say. /msg and other signed commands are blocked by ServerGamePacketListenerMixin.
        ServerMessageEvents.ALLOW_CHAT_MESSAGE.register((message, sender, params) -> !blockIfMuted(sender));

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) -> {
            // Replace vanilla /ban with ours (vanilla /pardon etc. are left alone)
            dispatcher.getRoot().getChildren().removeIf(node -> node.getName().equals("ban"));
            grumbot.<CommandSourceStack>commands(FabricActor::of, commandTypes()).build().values().forEach(dispatcher::register);
        });
    }

    /**
     * Fabric API permission predicates on every version. 26.4.1+ also only accepts Minecraft's own
     * argument and suggestion types in the command tree.
     */
    private static CommandTypes commandTypes() {
        CommandTypes.Adapter adapter = new CommandTypes.Adapter() {
            @Override
            @SuppressWarnings({"unchecked", "rawtypes"})
            public <S> Predicate<S> requirement(String node, Predicate<S> standard) {
                // Our commands are only ever registered for CommandSourceStack
                return (Predicate) PermissionPredicates.require(FabricActor.permissionId(node), FabricActor.DEFAULT_LEVEL);
            }

            //? if >=26.4.1 {
            /*@Override
            @SuppressWarnings({"unchecked", "rawtypes"})
            public <S> SuggestionProvider<S> suggestions(SuggestionProvider<S> provider) {
                // Our providers only need the builder, so the context's type doesn't matter
                return (SuggestionProvider) net.minecraft.commands.suggestions.SuggestionProviders.serverOnly(
                        (server, ctx, builder) -> provider.getSuggestions((com.mojang.brigadier.context.CommandContext) ctx, builder));
            }
            *///?}
        };
        //? if >=26.4.1 {
        /*return new CommandTypes(
                net.minecraft.commands.arguments.StringArgument.word(),
                net.minecraft.commands.arguments.StringArgument.greedyString(),
                adapter);
        *///?} else
        return new CommandTypes(StringArgumentType.word(), StringArgumentType.greedyString(), adapter);
    }

    /** @return {@code true} if the player is muted (and has been told so) */
    public static boolean blockIfMuted(ServerPlayer player) {
        return grumbot != null && grumbot.blockIfMuted(new FabricPlayer(player));
    }
}
