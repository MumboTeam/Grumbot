package io.github.mumboteam.grumbot.platform;

import io.github.mumboteam.grumbot.text.Text;

import java.util.Optional;
import java.util.UUID;

/** A platform-independent view of an online player. Only use from the server thread. */
public interface GrumbotPlayer extends Actor {
    UUID uuid();

    String name();

    void kick(Text reason);

    @Override
    default Optional<GrumbotPlayer> asPlayer() {
        return Optional.of(this);
    }
}
