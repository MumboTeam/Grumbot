package io.github.mumboteam.grumbot.fabric;

import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.platform.Platform;
import io.github.mumboteam.grumbot.platform.Profile;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.server.MinecraftServer;

import java.nio.file.Path;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

final class FabricPlatform implements Platform {
    private volatile MinecraftServer server;

    void attach(MinecraftServer server) {
        this.server = server;
    }

    private MinecraftServer server() {
        MinecraftServer server = this.server;
        if (server == null) throw new IllegalStateException("Server has not started yet");
        return server;
    }

    @Override
    public String name() {
        return "Fabric";
    }

    @Override
    public String minecraftVersion() {
        return FabricLoader.getInstance().getModContainer("minecraft")
                .orElseThrow().getMetadata().getVersion().getFriendlyString();
    }

    @Override
    public Path configFile() {
        // config/grumbot.json
        return FabricLoader.getInstance().getConfigDir().resolve("grumbot.json");
    }

    @Override
    public Collection<? extends GrumbotPlayer> onlinePlayers() {
        return server().getPlayerList().getPlayers().stream().map(FabricPlayer::new).toList();
    }

    @Override
    public Optional<? extends GrumbotPlayer> player(UUID uuid) {
        return Optional.ofNullable(server().getPlayerList().getPlayer(uuid)).map(FabricPlayer::new);
    }

    @Override
    public CompletableFuture<Optional<Profile>> resolveProfile(String name) {
        // The name cache may fall back to a (blocking) Mojang lookup, so keep it off the server thread
        MinecraftServer server = server();
        return CompletableFuture.supplyAsync(() -> server.services().nameToIdCache().get(name)
                .map(entry -> new Profile(entry.id(), entry.name())));
    }

    @Override
    public void runOnServerThread(Runnable task) {
        server().execute(task);
    }
}
