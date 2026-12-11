package io.github.mumboteam.grumbot.api;

import com.google.gson.Gson;

public final class Json {
    /**
     * Gson used for everything sent to or read from the API and Redis. It must stay a default
     * {@code new Gson()} (nulls omitted, HTML-safe escaping): the API and Redis depend on this exact format.
     */
    public static final Gson WIRE = new Gson();

    private Json() {
    }
}
