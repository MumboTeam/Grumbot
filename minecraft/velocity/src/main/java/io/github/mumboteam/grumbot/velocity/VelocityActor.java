package io.github.mumboteam.grumbot.velocity;

import com.velocitypowered.api.command.CommandSource;
import com.velocitypowered.api.proxy.Player;
import io.github.mumboteam.grumbot.platform.Actor;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.text.Text;

import java.util.Optional;

/** A non-player command source (the proxy console). */
record VelocityActor(CommandSource source) implements Actor {
    static Actor of(CommandSource source) {
        return source instanceof Player player ? new VelocityPlayer(player) : new VelocityActor(source);
    }

    @Override
    public void sendMessage(Text text) {
        source.sendMessage(VelocityText.toComponent(text));
    }

    @Override
    public boolean hasPermission(String node) {
        return source.hasPermission(node);
    }

    @Override
    public Optional<GrumbotPlayer> asPlayer() {
        return Optional.empty();
    }
}
