package io.github.mumboteam.grumbot.config;

import org.jetbrains.annotations.Nullable;

import java.util.List;
import java.util.Locale;

/**
 * Contents of {@code grumbot.json}. Field names and declaration order are the on-disk format
 * used by existing servers - do not rename or reorder them.
 */
public final class GrumbotConfig {
    /** Commands a muted player can't use on Paper (Fabric blocks every signed message command instead). */
    public static final List<String> DEFAULT_MUTED_COMMANDS = List.of(
            "msg", "tell", "w", "me", "say", "teammsg", "tm",
            "r", "reply", "whisper", "m", "pm", "dm", "message", "mail");

    private int configVersion;
    private String apiUri;
    private String apiKey;
    private String type;
    private String redisHost;
    private int redisPort;
    private String redisUser;
    private String redisPassword;
    private boolean redisTls;
    private String redisServername;
    // Optional. Left null when missing so existing files are never rewritten to include it.
    private @Nullable List<String> mutedCommands;

    private transient List<String> normalisedMutedCommands;

    /** Used by Gson: missing fields keep these defaults. */
    GrumbotConfig() {
        configVersion = ConfigManager.CURRENT_CONFIG_VERSION;
        apiUri = ConfigManager.DEFAULT_API_URI;
        apiKey = "";
        type = ConfigManager.TYPE_SPOONCRAFT;
        redisHost = ConfigManager.DEFAULT_REDIS_HOST;
        redisPort = ConfigManager.DEFAULT_REDIS_PORT;
        redisUser = ConfigManager.DEFAULT_REDIS_USER;
        redisPassword = ConfigManager.DEFAULT_REDIS_PASSWORD;
        redisTls = ConfigManager.DEFAULT_REDIS_TLS;
        redisServername = ConfigManager.DEFAULT_REDIS_SERVERNAME;
    }

    /** A brand-new config, as written when no file exists yet. */
    public static GrumbotConfig defaults() {
        GrumbotConfig config = new GrumbotConfig();
        config.mutedCommands = DEFAULT_MUTED_COMMANDS;
        return config;
    }

    public int configVersion() { return configVersion; }
    public String apiUri() { return apiUri; }
    public String apiKey() { return apiKey; }
    /** {@code spooncraft} or {@code events}; sent to the API and used for the Redis channel name. */
    public String type() { return type; }
    public String redisHost() { return redisHost; }
    public int redisPort() { return redisPort; }
    public String redisUser() { return redisUser; }
    public String redisPassword() { return redisPassword; }
    public boolean redisTls() { return redisTls; }
    public String redisServername() { return redisServername; }

    /** Lower-case command names without a leading slash. */
    public List<String> mutedCommands() {
        if (normalisedMutedCommands == null) {
            List<String> source = mutedCommands != null ? mutedCommands : DEFAULT_MUTED_COMMANDS;
            normalisedMutedCommands = source.stream()
                    .filter(command -> command != null && !command.isBlank())
                    .map(command -> command.trim().replaceFirst("^/", "").toLowerCase(Locale.ROOT))
                    .toList();
        }
        return normalisedMutedCommands;
    }

    /** Whether a command line (with or without the slash or a {@code namespace:} prefix) is in {@link #mutedCommands()}. */
    public boolean isMutedCommand(String commandLine) {
        String label = commandLine.strip();
        if (label.startsWith("/")) label = label.substring(1);
        int space = label.indexOf(' ');
        if (space >= 0) label = label.substring(0, space);
        int namespace = label.indexOf(':');
        if (namespace >= 0) label = label.substring(namespace + 1);
        return mutedCommands().contains(label.toLowerCase(Locale.ROOT));
    }

    void setConfigVersion(int configVersion) { this.configVersion = configVersion; }
    void setApiUri(String apiUri) { this.apiUri = apiUri; }
    void setApiKey(String apiKey) { this.apiKey = apiKey; }
    void setType(String type) { this.type = type; }
    void setRedisHost(String redisHost) { this.redisHost = redisHost; }
    void setRedisPort(int redisPort) { this.redisPort = redisPort; }
    void setRedisUser(String redisUser) { this.redisUser = redisUser; }
    void setRedisPassword(String redisPassword) { this.redisPassword = redisPassword; }
    void setRedisServername(String redisServername) { this.redisServername = redisServername; }
}
