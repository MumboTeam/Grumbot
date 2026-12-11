package io.github.mumboteam.grumbot.api;

import io.github.mumboteam.grumbot.config.GrumbotConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

/** Client for the Grumbot HTTP API. Paths, headers and bodies are a fixed contract with the API - do not change them. */
public final class ApiClient {
    private static final Duration WHITELIST_TIMEOUT = Duration.ofSeconds(5);
    private static final Logger LOGGER = LoggerFactory.getLogger("Grumbot");

    private final HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();
    private final Supplier<GrumbotConfig> config;

    public ApiClient(Supplier<GrumbotConfig> config) {
        this.config = config;
    }

    /** {@code GET <apiUri>} (without the trailing slash). Only used to log whether the API is reachable. */
    public CompletableFuture<Void> healthCheck() {
        String uri = config.get().apiUri();
        String base = uri.endsWith("/") ? uri.substring(0, uri.length() - 1) : uri;
        return send(() -> HttpRequest.newBuilder(URI.create(base))
                .header("Authorization", config.get().apiKey())
                .GET()
                .build()).thenApply(body -> null);
    }

    /** {@code POST <apiUri>mc/whitelist}, failing after the whitelist timeout (5 s). */
    public CompletableFuture<WhitelistResponse> whitelist(WhitelistRequest body) {
        return post("mc/whitelist", body)
                .thenApply(response -> {
                    WhitelistResponse parsed = Json.WIRE.fromJson(response, WhitelistResponse.class);
                    if (parsed == null) throw new ApiException("API returned an empty whitelist response");
                    return parsed;
                })
                .orTimeout(WHITELIST_TIMEOUT.toMillis(), TimeUnit.MILLISECONDS);
    }

    /** {@code POST <apiUri>mc/infractions}. Succeeds on any non-error status; the body is ignored. */
    public CompletableFuture<Void> logInfraction(InfractionRequest body) {
        return post("mc/infractions", body).thenApply(response -> null);
    }

    private CompletableFuture<String> post(String path, Object body) {
        String uri = config.get().apiUri() + path;
        String json = Json.WIRE.toJson(body);
        LOGGER.debug("Sending API request to {} with body {}", uri, json);
        return send(() -> HttpRequest.newBuilder(URI.create(uri))
                .header("Content-Type", "application/json")
                .header("Authorization", config.get().apiKey())
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build());
    }

    /** Builds and sends a request; a bad URI etc. becomes a failed future rather than an exception. */
    private CompletableFuture<String> send(Supplier<HttpRequest> requestBuilder) {
        HttpRequest request;
        try {
            request = requestBuilder.get();
        } catch (RuntimeException e) {
            return CompletableFuture.failedFuture(e);
        }
        return client.sendAsync(request, HttpResponse.BodyHandlers.ofString()).thenApply(response -> {
            if (response.statusCode() >= 400) {
                LOGGER.error("API Request to {} failed: {} {}", response.uri(), response.statusCode(), response.body());
                throw new ApiException("API returned error: " + response.statusCode() + " " + response.body());
            }
            return response.body();
        });
    }

    public static final class ApiException extends RuntimeException {
        public ApiException(String message) {
            super(message);
        }
    }
}
