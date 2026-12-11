package io.github.mumboteam.grumbot.fabric;

import com.mojang.serialization.JsonOps;
import io.github.mumboteam.grumbot.text.Text;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.ComponentSerialization;

final class FabricText {
    private FabricText() {
    }

    static Component toComponent(Text text) {
        return ComponentSerialization.CODEC.parse(JsonOps.INSTANCE, text.json())
                .result()
                .orElseGet(() -> Component.literal(text.plain()));
    }
}
