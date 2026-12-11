package io.github.mumboteam.grumbot.fabric;

import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.text.Text;
import me.lucko.fabric.api.permissions.v0.Permissions;
import net.minecraft.server.level.ServerPlayer;

import java.util.UUID;

record FabricPlayer(ServerPlayer player) implements GrumbotPlayer {
    @Override
    public UUID uuid() {
        return player.getUUID();
    }

    @Override
    public String name() {
        return player.getName().getString();
    }

    @Override
    public void kick(Text reason) {
        player.connection.disconnect(FabricText.toComponent(reason));
    }

    @Override
    public void sendMessage(Text text) {
        player.sendSystemMessage(FabricText.toComponent(text));
    }

    @Override
    public boolean hasPermission(String node) {
        return Permissions.check(player, node, FabricActor.DEFAULT_LEVEL);
    }
}
