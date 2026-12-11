package io.github.mumboteam.grumbot.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;

/**
 * Loads {@code grumbot.json}, migrating v1 files and normalising invalid values. The file is only
 * rewritten when something was migrated or normalised.
 */
public final class ConfigManager {
    static final int LEGACY_CONFIG_VERSION = 1;
    public static final int CURRENT_CONFIG_VERSION = 2;
    static final String TYPE_SPOONCRAFT = "spooncraft";
    static final String TYPE_EVENTS = "events";
    static final String DEFAULT_API_URI = "http://localhost:3000/api/";
    static final String DEFAULT_REDIS_HOST = "redis.example.com";
    static final int DEFAULT_REDIS_PORT = 6379;
    static final String DEFAULT_REDIS_USER = "default";
    static final String DEFAULT_REDIS_PASSWORD = "password";
    static final boolean DEFAULT_REDIS_TLS = true;
    static final String DEFAULT_REDIS_SERVERNAME = "redis.example.com";

    private static final Logger LOGGER = LoggerFactory.getLogger("Grumbot");
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();

    private ConfigManager() {
    }

    /** Loads the config, creating or rewriting the file if needed. Falls back to defaults on I/O errors. */
    public static GrumbotConfig load(Path path) {
        try {
            if (path.getParent() != null && !Files.exists(path.getParent())) {
                Files.createDirectories(path.getParent());
            }

            if (!Files.exists(path)) {
                LOGGER.info("Writing new config file");
                GrumbotConfig config = GrumbotConfig.defaults();
                save(path, config);
                return config;
            }

            JsonObject json;
            try (Reader reader = Files.newBufferedReader(path)) {
                JsonElement element = JsonParser.parseReader(reader);
                json = element != null && element.isJsonObject() ? element.getAsJsonObject() : new JsonObject();
            }

            boolean migrated = migrate(json);
            if (!json.has("redisTls")) {
                json.addProperty("redisTls", DEFAULT_REDIS_TLS);
                migrated = true;
            }
            GrumbotConfig config = GSON.fromJson(json, GrumbotConfig.class);
            boolean normalised = normalise(config);

            if (migrated || normalised) {
                save(path, config);
            }
            return config;
        } catch (IOException e) {
            LOGGER.error("An error occurred while loading config, using default config", e);
            return GrumbotConfig.defaults();
        }
    }

    public static void save(Path path, GrumbotConfig config) {
        try (Writer writer = Files.newBufferedWriter(path)) {
            GSON.toJson(config, writer);
        } catch (IOException e) {
            LOGGER.error("An error occurred while saving config", e);
        }
    }

    private static boolean migrate(JsonObject json) {
        int version = json.has("configVersion") ? json.get("configVersion").getAsInt() : LEGACY_CONFIG_VERSION;
        boolean changed = false;

        while (version < CURRENT_CONFIG_VERSION) {
            if (version == LEGACY_CONFIG_VERSION) {
                migrateV1ToV2(json);
                version++;
            } else {
                LOGGER.warn("Unknown config version {}, resetting config to defaults.", version);
                json.entrySet().clear();
                json.addProperty("configVersion", CURRENT_CONFIG_VERSION);
                version = CURRENT_CONFIG_VERSION;
            }
            changed = true;
        }
        return changed;
    }

    private static void migrateV1ToV2(JsonObject json) {
        JsonElement spooncraft = json.get("spooncraft");
        String type = spooncraft == null || spooncraft.isJsonNull() || "true".equalsIgnoreCase(spooncraft.getAsString())
                ? TYPE_SPOONCRAFT
                : TYPE_EVENTS;
        JsonElement apiUri = json.get("apiUri");
        JsonElement apiKey = json.get("apiKey");

        json.entrySet().clear();
        json.addProperty("configVersion", CURRENT_CONFIG_VERSION);
        json.addProperty("apiUri", apiUri != null && !apiUri.isJsonNull() ? apiUri.getAsString() : DEFAULT_API_URI);
        json.addProperty("apiKey", apiKey != null && !apiKey.isJsonNull() ? apiKey.getAsString() : "");
        json.addProperty("type", type);

        LOGGER.debug("Migrated config v1 -> v2.");
    }

    private static boolean normalise(GrumbotConfig config) {
        boolean changed = false;

        if (config.configVersion() != CURRENT_CONFIG_VERSION) {
            config.setConfigVersion(CURRENT_CONFIG_VERSION);
            changed = true;
        }
        if (config.apiUri() == null || config.apiUri().isBlank()) {
            LOGGER.warn("Invalid API URI, defaulting to localhost");
            config.setApiUri(DEFAULT_API_URI);
            changed = true;
        }
        if (config.apiKey() == null) {
            config.setApiKey("");
            changed = true;
        }

        String type = config.type();
        if (type == null || type.isBlank()) {
            config.setType(TYPE_SPOONCRAFT);
            changed = true;
        } else {
            String normalisedType = type.trim().toLowerCase(Locale.ROOT);
            if (!normalisedType.equals(TYPE_SPOONCRAFT) && !normalisedType.equals(TYPE_EVENTS)) {
                LOGGER.warn("Unknown config type '{}', defaulting to '{}'.", type, TYPE_SPOONCRAFT);
                normalisedType = TYPE_SPOONCRAFT;
            }
            if (!normalisedType.equals(type)) changed = true;
            config.setType(normalisedType);
        }

        if (config.redisHost() == null || config.redisHost().isBlank()) {
            config.setRedisHost(DEFAULT_REDIS_HOST);
            changed = true;
        }
        if (config.redisPort() <= 0 || config.redisPort() > 65535) {
            config.setRedisPort(DEFAULT_REDIS_PORT);
            changed = true;
        }
        if (config.redisUser() == null || config.redisUser().isBlank()) {
            config.setRedisUser(DEFAULT_REDIS_USER);
            changed = true;
        }
        if (config.redisPassword() == null) {
            config.setRedisPassword(DEFAULT_REDIS_PASSWORD);
            changed = true;
        }
        if (config.redisServername() == null || config.redisServername().isBlank()) {
            config.setRedisServername(DEFAULT_REDIS_SERVERNAME);
            changed = true;
        }
        return changed;
    }
}
