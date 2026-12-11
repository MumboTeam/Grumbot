package io.github.mumboteam.grumbot.paper;

import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.text.Text;
import org.bukkit.entity.Player;

import java.util.UUID;

record PaperPlayer(Player player) implements GrumbotPlayer {
    @Override
    public UUID uuid() {
        return player.getUniqueId();
    }

    @Override
    public String name() {
        return player.getName();
    }

    @Override
    public void kick(Text reason) {
        player.kick(PaperText.toComponent(reason));
    }

    @Override
    public void sendMessage(Text text) {
        player.sendMessage(PaperText.toComponent(text));
    }

    @Override
    public boolean hasPermission(String node) {
        return player.hasPermission(node);
    }
}
