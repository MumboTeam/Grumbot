package io.github.mumboteam.grumbot.velocity;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.velocitypowered.api.network.ProtocolVersion;
import com.velocitypowered.api.proxy.ProxyServer;
import io.github.mumboteam.grumbot.Grumbot;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.platform.Platform;
import io.github.mumboteam.grumbot.platform.Profile;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Pattern;

final class VelocityPlatform implements Platform {
    private static final String PROFILE_LOOKUP = "https://api.minecraftservices.com/minecraft/profile/lookup/name/";
    private static final Pattern VALID_NAME = Pattern.compile("[A-Za-z0-9_]{1,16}");

    private final ProxyServer proxy;
    private final Object plugin;
    private final Path dataDirectory;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    VelocityPlatform(ProxyServer proxy, Object plugin, Path dataDirectory) {
        this.proxy = proxy;
        this.plugin = plugin;
        this.dataDirectory = dataDirectory;
    }

    @Override
    public String name() {
        return proxy.getVersion().getName();
    }

    /** A proxy serves a range of versions, e.g. "1.7.2-26.4.1". */
    @Override
    public String minecraftVersion() {
        return ProtocolVersion.SUPPORTED_VERSION_STRING;
    }

    @Override
    public Path configFile() {
        // plugins/grumbot/grumbot.json
        return dataDirectory.resolve("grumbot.json");
    }

    @Override
    public Collection<? extends GrumbotPlayer> onlinePlayers() {
        return proxy.getAllPlayers().stream().map(VelocityPlayer::new).toList();
    }

    @Override
    public Optional<? extends GrumbotPlayer> player(UUID uuid) {
        return proxy.getPlayer(uuid).map(VelocityPlayer::new);
    }

    /** A proxy keeps no user cache, so offline players are always looked up through Mojang. */
    @Override
    public CompletableFuture<Optional<Profile>> resolveProfile(String name) {
        if (!VALID_NAME.matcher(name).matches()) return CompletableFuture.completedFuture(Optional.empty());
        HttpRequest request = HttpRequest.newBuilder(URI.create(PROFILE_LOOKUP + name))
                .timeout(Duration.ofSeconds(5))
                .GET()
                .build();
        return http.sendAsync(request, HttpResponse.BodyHandlers.ofString()).<Optional<Profile>>thenApply(response -> {
            if (response.statusCode() == 404 || response.statusCode() == 204) return Optional.empty();
            if (response.statusCode() != 200) {
                throw new IllegalStateException("Mojang profile lookup returned " + response.statusCode());
            }
            JsonObject profile = JsonParser.parseString(response.body()).getAsJsonObject();
            return Optional.of(new Profile(parseUuid(profile.get("id").getAsString()), profile.get("name").getAsString()));
        }).whenComplete((profile, error) -> {
            if (error != null) Grumbot.LOGGER.warn("Could not look up player {}: {}", name, error.toString());
        });
    }

    /**
     * Velocity has no main thread and its API is thread-safe, so this only moves the task off whatever
     * thread called it (often an HTTP client thread) onto Velocity's scheduler, which logs any exception.
     */
    @Override
    public void runOnServerThread(Runnable task) {
        proxy.getScheduler().buildTask(plugin, task).schedule();
    }

    /** Mojang returns UUIDs without dashes. */
    private static UUID parseUuid(String dashless) {
        return new UUID(Long.parseUnsignedLong(dashless.substring(0, 16), 16),
                Long.parseUnsignedLong(dashless.substring(16), 16));
    }
}
