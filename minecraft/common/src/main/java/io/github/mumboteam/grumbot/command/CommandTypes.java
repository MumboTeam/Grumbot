package io.github.mumboteam.grumbot.command;

import com.mojang.brigadier.arguments.ArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.suggestion.SuggestionProvider;

import java.util.function.Predicate;

/**
 * The argument, suggestion and permission types the commands are built from. Most platforms use plain
 * Brigadier; Fabric uses Fabric API's permission predicates, and on Minecraft 26.4.1+ Minecraft's own
 * argument and suggestion wrappers (the command tree rejects anything else there).
 */
public record CommandTypes(ArgumentType<String> word, ArgumentType<String> greedyString, Adapter adapter) {
    public static final CommandTypes BRIGADIER = new CommandTypes(
            StringArgumentType.word(), StringArgumentType.greedyString(), new Adapter() {});

    /** Converts the Brigadier pieces the commands are built from into ones the platform accepts. */
    public interface Adapter {
        default <S> SuggestionProvider<S> suggestions(SuggestionProvider<S> provider) {
            return provider;
        }

        /**
         * @param node     the permission node, e.g. {@code grumbot.commands.ban}
         * @param standard a check through {@link io.github.mumboteam.grumbot.platform.Actor#hasPermission}
         */
        default <S> Predicate<S> requirement(String node, Predicate<S> standard) {
            return standard;
        }
    }
}
