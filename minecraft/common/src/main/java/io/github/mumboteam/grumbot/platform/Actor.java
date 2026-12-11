package io.github.mumboteam.grumbot.platform;

import io.github.mumboteam.grumbot.text.Text;

import java.util.Optional;

/** Something that runs commands or receives messages: a player, the console, a command block. */
public interface Actor {
    void sendMessage(Text text);

    /** Permission check; each platform applies its own default for players without an explicit permission. */
    boolean hasPermission(String node);

    Optional<GrumbotPlayer> asPlayer();
}
