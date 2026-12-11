package io.github.mumboteam.grumbot.redis;

import io.github.mumboteam.grumbot.config.GrumbotConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import redis.clients.jedis.DefaultJedisClientConfig;
import redis.clients.jedis.HostAndPort;
import redis.clients.jedis.Jedis;
import redis.clients.jedis.JedisPubSub;

import javax.net.ssl.SNIHostName;
import javax.net.ssl.SSLParameters;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import java.util.function.Supplier;

/** Subscribes to {@code <type>:infractions} and reconnects every 5 seconds if the connection drops. */
public final class RedisInfractionListener {
    private static final Logger LOGGER = LoggerFactory.getLogger("Grumbot");
    private static final long RETRY_DELAY_MILLIS = 5000;

    private final Supplier<GrumbotConfig> config;
    private final Consumer<IncomingInfraction> handler;
    private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
        Thread thread = new Thread(r, "grumbot-redis-infractions");
        thread.setDaemon(true);
        return thread;
    });
    private volatile boolean running;
    private volatile JedisPubSub subscription;

    public RedisInfractionListener(Supplier<GrumbotConfig> config, Consumer<IncomingInfraction> handler) {
        this.config = config;
        this.handler = handler;
    }

    public synchronized void start() {
        if (running) return;
        running = true;
        worker.submit(this::run);
    }

    public synchronized void stop() {
        running = false;
        JedisPubSub current = subscription;
        if (current != null) {
            try {
                current.unsubscribe();
            } catch (Exception ignored) {
            }
        }
        worker.shutdownNow();
    }

    private void run() {
        while (running && !Thread.currentThread().isInterrupted()) {
            GrumbotConfig config = this.config.get();
            String channel = IncomingInfraction.channelFor(config.type());

            try (Jedis jedis = new Jedis(new HostAndPort(config.redisHost(), config.redisPort()), clientConfig(config))) {
                LOGGER.info("Connecting to Redis infractions channel: {}", channel);
                JedisPubSub pubSub = new JedisPubSub() {
                    @Override
                    public void onMessage(String redisChannel, String message) {
                        IncomingInfraction infraction = IncomingInfraction.parse(redisChannel, message);
                        if (infraction == null) {
                            LOGGER.warn("Ignoring malformed infraction message from [{}]: {}", redisChannel, message);
                            return;
                        }
                        try {
                            handler.accept(infraction);
                        } catch (Exception e) {
                            LOGGER.error("Failed to handle infraction from Redis", e);
                        }
                    }
                };
                subscription = pubSub;
                jedis.subscribe(pubSub, channel);
            } catch (Exception e) {
                if (!running) break;
                LOGGER.warn("Redis infraction listener disconnected, retrying in 5s: {}", e.getMessage());
                sleep();
            } finally {
                subscription = null;
            }
        }
    }

    private static DefaultJedisClientConfig clientConfig(GrumbotConfig config) {
        DefaultJedisClientConfig.Builder builder = DefaultJedisClientConfig.builder()
                .user(config.redisUser())
                .password(config.redisPassword())
                .ssl(config.redisTls());

        if (config.redisTls() && config.redisServername() != null && !config.redisServername().isBlank()) {
            SSLParameters ssl = new SSLParameters();
            ssl.setServerNames(List.of(new SNIHostName(config.redisServername())));
            builder.sslParameters(ssl);
        }
        return builder.build();
    }

    private static void sleep() {
        try {
            TimeUnit.MILLISECONDS.sleep(RETRY_DELAY_MILLIS);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }
}
