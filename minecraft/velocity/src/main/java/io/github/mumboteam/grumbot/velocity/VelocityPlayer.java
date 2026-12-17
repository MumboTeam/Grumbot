package io.github.mumboteam.grumbot.velocity;

import com.velocitypowered.api.proxy.Player;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.text.Text;

import java.util.UUID;

record VelocityPlayer(Player player) implements GrumbotPlayer {
    @Override
    public UUID uuid() {
        return player.getUniqueId();
    }

    @Override
    public String name() {
        return player.getUsername();
    }

    @Override
    public void kick(Text reason) {
        player.disconnect(VelocityText.toComponent(reason));
    }

    @Override
    public void sendMessage(Text text) {
        player.sendMessage(VelocityText.toComponent(text));
    }

    /** Velocity has no ops: without a permissions plugin (LuckPerms) every player check is false. */
    @Override
    public boolean hasPermission(String node) {
        return player.hasPermission(node);
    }
}
