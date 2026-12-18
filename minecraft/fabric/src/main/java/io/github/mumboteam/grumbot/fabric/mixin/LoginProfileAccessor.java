package io.github.mumboteam.grumbot.fabric.mixin;

import com.mojang.authlib.GameProfile;
import net.minecraft.server.network.ServerLoginPacketListenerImpl;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;

/** The joining player's profile, needed for the whitelist check at login. */
@Mixin(ServerLoginPacketListenerImpl.class)
public interface LoginProfileAccessor {
    // Renamed to resolvedUserProfile in 26.4.1
    //? if >=26.4.1 {
    /*@Accessor("resolvedUserProfile")
    *///?} else
    @Accessor("authenticatedProfile")
    GameProfile grumbot$getAuthenticatedProfile();
}
