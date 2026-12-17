package io.github.mumboteam.grumbot.velocity;

import com.google.inject.Inject;
import com.velocitypowered.api.command.BrigadierCommand;
import com.velocitypowered.api.command.CommandManager;
import com.velocitypowered.api.command.CommandSource;
import com.velocitypowered.api.event.EventTask;
import com.velocitypowered.api.event.ResultedEvent;
import com.velocitypowered.api.event.Subscribe;
import com.velocitypowered.api.event.command.CommandExecuteEvent;
import com.velocitypowered.api.event.connection.LoginEvent;
import com.velocitypowered.api.event.player.PlayerChatEvent;
import com.velocitypowered.api.event.proxy.ProxyInitializeEvent;
import com.velocitypowered.api.event.proxy.ProxyShutdownEvent;
import com.velocitypowered.api.plugin.PluginContainer;
import com.velocitypowered.api.plugin.annotation.DataDirectory;
import com.velocitypowered.api.proxy.Player;
import com.velocitypowered.api.proxy.ProxyServer;
import io.github.mumboteam.grumbot.Grumbot;

import java.nio.file.Path;

/**
 * Velocity entrypoint: wires proxy events into the platform-independent core. Velocity registers this
 * instance as a listener itself.
 *
 * <p>Chat and command mutes work by cancelling the event, which Velocity only allows for unsigned
 * messages. That holds when the servers have {@code enforce-secure-profile} off and run FreedomChat
 * (or similar); a signed message from a muted player would get them disconnected instead.
 */
public final class GrumbotVelocity {
    private final ProxyServer proxy;
    private final Path dataDirectory;
    private final PluginContainer container;
    private Grumbot grumbot;

    @Inject
    public GrumbotVelocity(ProxyServer proxy, @DataDirectory Path dataDirectory, PluginContainer container) {
        this.proxy = proxy;
        this.dataDirectory = dataDirectory;
        this.container = container;
    }

    @Subscribe
    public void onProxyInitialize(ProxyInitializeEvent event) {
        VelocityPlatform platform = new VelocityPlatform(proxy, this, dataDirectory);
        grumbot = new Grumbot(platform, container.getDescription().getVersion().orElse("unknown"));
        grumbot.start();

        CommandManager commands = proxy.getCommandManager();
        grumbot.<CommandSource>commands(VelocityActor::of).build().values().forEach(builder -> {
            BrigadierCommand command = new BrigadierCommand(builder);
            commands.register(commands.metaBuilder(command).plugin(this).build(), command);
        });
    }

    @Subscribe
    public void onProxyShutdown(ProxyShutdownEvent event) {
        if (grumbot != null) grumbot.stop();
    }

    /** After authentication, so the UUID is the player's real one. The API call runs without blocking a thread. */
    @Subscribe
    public EventTask onLogin(LoginEvent event) {
        if (!event.getResult().isAllowed()) return null;
        Player player = event.getPlayer();
        return EventTask.resumeWhenComplete(grumbot.onLogin(player.getUniqueId(), player.getUsername())
                .thenAccept(decision -> {
                    if (!decision.allowed()) {
                        event.setResult(ResultedEvent.ComponentResult.denied(VelocityText.toComponent(decision.kickMessage())));
                    }
                }));
    }

    /** Deprecated only because denying a signed message disconnects the player; see the class comment. */
    @SuppressWarnings("deprecation")
    @Subscribe(priority = Short.MIN_VALUE) // last, after other plugins
    public void onChat(PlayerChatEvent event) {
        if (!event.getResult().isAllowed()) return;
        if (grumbot.blockIfMuted(new VelocityPlayer(event.getPlayer()))) {
            event.setResult(PlayerChatEvent.ChatResult.denied());
        }
    }

    /** Fires for every command a player sends, including ones the proxy forwards to the backend server. */
    @Subscribe(priority = Short.MIN_VALUE) // last, after other plugins
    public void onCommand(CommandExecuteEvent event) {
        if (!event.getResult().isAllowed() || !(event.getCommandSource() instanceof Player player)) return;
        if (grumbot.isMutedCommand(event.getCommand()) && grumbot.blockIfMuted(new VelocityPlayer(player))) {
            event.setResult(CommandExecuteEvent.CommandResult.denied());
        }
    }
}
