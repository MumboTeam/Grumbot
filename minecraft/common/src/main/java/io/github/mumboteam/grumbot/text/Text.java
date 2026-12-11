package io.github.mumboteam.grumbot.text;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;

/**
 * A chat component in vanilla JSON text format. Common code builds every message with this; each
 * platform converts it to its native component type once, at the edge.
 */
public final class Text {
    private final JsonElement json;

    private Text(JsonElement json) {
        this.json = json;
    }

    public static Text literal(String text) {
        JsonObject object = new JsonObject();
        object.addProperty("text", text);
        return new Text(object);
    }

    /**
     * Wraps text that should be a JSON component (e.g. a kick message from the API). Anything that isn't
     * valid JSON becomes plain text; platforms also fall back to {@link #plain()} if their decoder rejects it.
     */
    public static Text fromJsonOrPlain(String text) {
        try {
            JsonElement element = JsonParser.parseString(text);
            if (element.isJsonObject() || element.isJsonArray()) return new Text(element);
        } catch (RuntimeException ignored) {
        }
        return literal(text);
    }

    public Text color(Color color) {
        return with("color", new JsonPrimitive(color.id()));
    }

    public Text bold(boolean bold) {
        return with("bold", new JsonPrimitive(bold));
    }

    public Text append(Text child) {
        JsonObject copy = asObject();
        JsonArray extra = copy.has("extra") ? copy.getAsJsonArray("extra").deepCopy() : new JsonArray();
        extra.add(child.json.deepCopy());
        copy.add("extra", extra);
        return new Text(copy);
    }

    public JsonElement json() {
        return json.deepCopy();
    }

    /** The text with all formatting removed, for logging and as a fallback. */
    public String plain() {
        StringBuilder out = new StringBuilder();
        appendPlain(json, out);
        return out.toString();
    }

    private Text with(String key, JsonElement value) {
        JsonObject copy = asObject();
        copy.add(key, value);
        return new Text(copy);
    }

    private JsonObject asObject() {
        if (json.isJsonObject()) return json.getAsJsonObject().deepCopy();
        JsonObject wrapper = new JsonObject();
        wrapper.addProperty("text", "");
        JsonArray extra = new JsonArray();
        extra.add(json.deepCopy());
        wrapper.add("extra", extra);
        return wrapper;
    }

    private static void appendPlain(JsonElement element, StringBuilder out) {
        if (element.isJsonPrimitive()) {
            out.append(element.getAsString());
        } else if (element.isJsonArray()) {
            element.getAsJsonArray().forEach(child -> appendPlain(child, out));
        } else if (element.isJsonObject()) {
            JsonObject object = element.getAsJsonObject();
            if (object.has("text")) out.append(object.get("text").getAsString());
            if (object.has("extra")) appendPlain(object.get("extra"), out);
        }
    }

    @Override
    public String toString() {
        return json.toString();
    }

    public enum Color {
        RED("red"), YELLOW("yellow"), GREEN("green"), GRAY("gray");

        private final String id;

        Color(String id) {
            this.id = id;
        }

        public String id() {
            return id;
        }
    }
}
