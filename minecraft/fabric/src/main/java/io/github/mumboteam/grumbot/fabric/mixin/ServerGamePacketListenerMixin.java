package io.github.mumboteam.grumbot.fabric.mixin;

import io.github.mumboteam.grumbot.fabric.GrumbotFabric;
import net.minecraft.network.chat.LastSeenMessages;
import net.minecraft.network.protocol.game.ServerboundChatCommandSignedPacket;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.ServerGamePacketListenerImpl;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Blocks signed commands (/msg, /tell, /teammsg, /me, /say...) from muted players. Fabric API has no
 * event for private messages; plain chat is handled with {@code ServerMessageEvents.ALLOW_CHAT_MESSAGE}.
 */
@Mixin(ServerGamePacketListenerImpl.class)
public abstract class ServerGamePacketListenerMixin {
    @Shadow
    public ServerPlayer player;

    @Inject(method = "performSignedChatCommand", at = @At("HEAD"), cancellable = true)
    private void grumbot$blockMutedCommand(ServerboundChatCommandSignedPacket packet, LastSeenMessages lastSeenMessages, CallbackInfo ci) {
        if (GrumbotFabric.blockIfMuted(player)) ci.cancel();
    }
}
