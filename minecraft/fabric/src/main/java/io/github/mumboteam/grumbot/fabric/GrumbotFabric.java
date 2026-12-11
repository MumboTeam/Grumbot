package io.github.mumboteam.grumbot.fabric;

import com.mojang.authlib.GameProfile;
import io.github.mumboteam.grumbot.Grumbot;
import io.github.mumboteam.grumbot.fabric.mixin.LoginProfileAccessor;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.message.v1.ServerMessageEvents;
import net.fabricmc.fabric.api.networking.v1.ServerLoginConnectionEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.server.level.ServerPlayer;

/** Fabric entrypoint: wires Fabric API events into the platform-independent core. */
public final class GrumbotFabric implements DedicatedServerModInitializer {
    private static Grumbot grumbot;

    @Override
    public void onInitializeServer() {
        String version = FabricLoader.getInstance().getModContainer(Grumbot.ID)
                .orElseThrow().getMetadata().getVersion().getFriendlyString();
        FabricPlatform platform = new FabricPlatform();
        grumbot = new Grumbot(platform, version);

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
            grumbot.<CommandSourceStack>commands(FabricActor::of).build().values().forEach(dispatcher::register);
        });
    }

    /** @return {@code true} if the player is muted (and has been told so) */
    public static boolean blockIfMuted(ServerPlayer player) {
        return grumbot != null && grumbot.blockIfMuted(new FabricPlayer(player));
    }
}
