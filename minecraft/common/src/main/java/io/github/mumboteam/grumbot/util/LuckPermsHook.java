package io.github.mumboteam.grumbot.util;

import net.luckperms.api.LuckPermsProvider;
import net.luckperms.api.model.user.User;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/** Permission and prefix checks through LuckPerms, which has the same API on every platform. */
public final class LuckPermsHook {
    private static final boolean PRESENT = classExists();

    private LuckPermsHook() {
    }

    /** @return {@code false} if LuckPerms isn't installed */
    public static CompletableFuture<Boolean> hasPermission(UUID uuid, String node) {
        if (!PRESENT) return CompletableFuture.completedFuture(false);
        try {
            return LuckPermsProvider.get().getUserManager().loadUser(uuid)
                    .thenApply(user -> user.getCachedData().getPermissionData().checkPermission(node).asBoolean());
        } catch (IllegalStateException notLoaded) {
            return CompletableFuture.completedFuture(false);
        }
    }

    /** Whether an online player has a prefix, their own or a group's. {@code false} if LuckPerms isn't installed. */
    public static boolean hasPrefix(UUID uuid) {
        if (!PRESENT) return false;
        try {
            User user = LuckPermsProvider.get().getUserManager().getUser(uuid);
            if (user == null) return false;
            String prefix = user.getCachedData().getMetaData().getPrefix();
            return prefix != null && !prefix.isBlank();
        } catch (IllegalStateException notLoaded) {
            return false;
        }
    }

    private static boolean classExists() {
        try {
            Class.forName("net.luckperms.api.LuckPermsProvider", false, LuckPermsHook.class.getClassLoader());
            return true;
        } catch (ClassNotFoundException | LinkageError e) {
            return false;
        }
    }
}
