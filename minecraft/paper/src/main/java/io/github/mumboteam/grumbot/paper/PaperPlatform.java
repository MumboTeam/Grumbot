package io.github.mumboteam.grumbot.paper;

import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.platform.Platform;
import io.github.mumboteam.grumbot.platform.Profile;
import org.bukkit.Bukkit;
import org.bukkit.OfflinePlayer;
import org.bukkit.plugin.Plugin;

import java.nio.file.Path;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

final class PaperPlatform implements Platform {
    private final Plugin plugin;

    PaperPlatform(Plugin plugin) {
        this.plugin = plugin;
    }

    @Override
    public String name() {
        return Bukkit.getName();
    }

    @Override
    public String minecraftVersion() {
        return Bukkit.getMinecraftVersion();
    }

    @Override
    public Path configFile() {
        // plugins/Grumbot/grumbot.json
        return plugin.getDataFolder().toPath().resolve("grumbot.json");
    }

    @Override
    public Collection<? extends GrumbotPlayer> onlinePlayers() {
        return Bukkit.getOnlinePlayers().stream().map(PaperPlayer::new).toList();
    }

    @Override
    public Optional<? extends GrumbotPlayer> player(UUID uuid) {
        return Optional.ofNullable(Bukkit.getPlayer(uuid)).map(PaperPlayer::new);
    }

    @Override
    public CompletableFuture<Optional<Profile>> resolveProfile(String name) {
        OfflinePlayer cached = Bukkit.getOfflinePlayerIfCached(name);
        if (cached != null) {
            String cachedName = cached.getName() != null ? cached.getName() : name;
            return CompletableFuture.completedFuture(Optional.of(new Profile(cached.getUniqueId(), cachedName)));
        }
        return Bukkit.createProfile(name).update().thenApply(profile -> profile.getId() == null
                ? Optional.empty()
                : Optional.of(new Profile(profile.getId(), profile.getName() != null ? profile.getName() : name)));
    }

    @Override
    public void runOnServerThread(Runnable task) {
        if (Bukkit.isPrimaryThread()) {
            task.run();
        } else {
            Bukkit.getScheduler().runTask(plugin, task);
        }
    }
}
