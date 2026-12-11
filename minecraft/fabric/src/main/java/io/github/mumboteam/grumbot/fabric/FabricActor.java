package io.github.mumboteam.grumbot.fabric;

import io.github.mumboteam.grumbot.platform.Actor;
import io.github.mumboteam.grumbot.platform.GrumbotPlayer;
import io.github.mumboteam.grumbot.text.Text;
import me.lucko.fabric.api.permissions.v0.Permissions;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.PermissionLevel;

import java.util.Optional;

/** A non-player command source (console, command block). */
record FabricActor(CommandSourceStack source) implements Actor {
    /** Without a permissions mod, moderators and above get every Grumbot permission. */
    static final PermissionLevel DEFAULT_LEVEL = PermissionLevel.MODERATORS;

    static Actor of(CommandSourceStack source) {
        ServerPlayer player = source.getPlayer();
        return player != null ? new FabricPlayer(player) : new FabricActor(source);
    }

    @Override
    public void sendMessage(Text text) {
        source.sendSystemMessage(FabricText.toComponent(text));
    }

    @Override
    public boolean hasPermission(String node) {
        return Permissions.check(source, node, DEFAULT_LEVEL);
    }

    @Override
    public Optional<GrumbotPlayer> asPlayer() {
        return Optional.empty();
    }
}
