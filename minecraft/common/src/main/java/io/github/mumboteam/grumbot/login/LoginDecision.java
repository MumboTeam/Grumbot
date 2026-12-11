package io.github.mumboteam.grumbot.login;

import io.github.mumboteam.grumbot.text.Text;
import org.jetbrains.annotations.Nullable;

/** Whether a joining player may log in, and the kick message if not. */
public record LoginDecision(boolean allowed, @Nullable Text kickMessage) {
    private static final LoginDecision ALLOW = new LoginDecision(true, null);

    public static LoginDecision allow() {
        return ALLOW;
    }

    public static LoginDecision deny(Text kickMessage) {
        return new LoginDecision(false, kickMessage);
    }
}
