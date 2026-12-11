package io.github.mumboteam.grumbot.paper;

import io.github.mumboteam.grumbot.text.Text;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.gson.GsonComponentSerializer;

final class PaperText {
    private PaperText() {
    }

    static Component toComponent(Text text) {
        try {
            return GsonComponentSerializer.gson().deserializeFromTree(text.json());
        } catch (RuntimeException e) {
            return Component.text(text.plain());
        }
    }
}
