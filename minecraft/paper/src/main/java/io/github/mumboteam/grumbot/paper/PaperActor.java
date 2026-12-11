package io.github.mumboteam.grumbot.paper;

import io.github.mumboteam.grumbot.platform.Actor;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.text.Text;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.Optional;

/** A non-player command sender (console, command block). */
record PaperActor(CommandSender sender) implements Actor {
    static Actor of(CommandSender sender) {
        return sender instanceof Player player ? new PaperPlayer(player) : new PaperActor(sender);
    }

    @Override
    public void sendMessage(Text text) {
        sender.sendMessage(PaperText.toComponent(text));
    }

    @Override
    public boolean hasPermission(String node) {
        return sender.hasPermission(node);
    }

    @Override
    public Optional<GrumbotPlayer> asPlayer() {
        return Optional.empty();
    }
}
