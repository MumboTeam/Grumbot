package io.github.mumboteam.grumbot.paper;

import io.github.mumboteam.grumbot.Grumbot;
import io.github.mumboteam.grumbot.login.LoginDecision;
import io.papermc.paper.command.brigadier.CommandSourceStack;
import io.papermc.paper.event.player.AsyncChatEvent;
import io.papermc.paper.plugin.lifecycle.event.types.LifecycleEvents;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.AsyncPlayerPreLoginEvent;
import org.bukkit.event.player.PlayerCommandPreprocessEvent;
import org.bukkit.plugin.java.JavaPlugin;

/** Paper entrypoint: wires Paper events into the platform-independent core. */
public final class GrumbotPaper extends JavaPlugin implements Listener {
    private Grumbot grumbot;

    @Override
    public void onEnable() {
        PaperPlatform platform = new PaperPlatform(this);
        grumbot = new Grumbot(platform, getPluginMeta().getVersion());
        grumbot.start();

        getServer().getPluginManager().registerEvents(this, this);
        if (getServer().getPluginManager().isPluginEnabled("PlaceholderAPI")) {
            new PaperPlaceholders(grumbot, getPluginMeta().getVersion()).register();
        }
        getLifecycleManager().registerEventHandler(LifecycleEvents.COMMANDS, event -> {
            grumbot.<CommandSourceStack>commands(source -> PaperActor.of(source.getSender())).build()
                    .forEach((action, command) -> event.registrar().register(command.build(), action.description()));
        });
    }

    @Override
    public void onDisable() {
        if (grumbot != null) grumbot.stop();
    }

    @EventHandler
    public void onPreLogin(AsyncPlayerPreLoginEvent event) {
        LoginDecision decision = grumbot.onLogin(event.getUniqueId(), event.getName()).join();
        if (!decision.allowed()) {
            event.disallow(AsyncPlayerPreLoginEvent.Result.KICK_WHITELIST, PaperText.toComponent(decision.kickMessage()));
        }
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onChat(AsyncChatEvent event) {
        if (grumbot.blockIfMuted(new PaperPlayer(event.getPlayer()))) event.setCancelled(true);
    }

    @EventHandler(priority = EventPriority.HIGHEST, ignoreCancelled = true)
    public void onCommand(PlayerCommandPreprocessEvent event) {
        if (grumbot.isMutedCommand(event.getMessage()) && grumbot.blockIfMuted(new PaperPlayer(event.getPlayer()))) {
            event.setCancelled(true);
        }
    }
}
