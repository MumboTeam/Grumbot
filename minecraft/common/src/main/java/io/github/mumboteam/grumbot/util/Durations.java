package io.github.mumboteam.grumbot.util;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Parses command lengths like {@code 30m} or {@code 1d12h}, and formats millis for players. */
public final class Durations {
    private static final Pattern FULL = Pattern.compile("^(\\d+[smhd])+$");
    private static final Pattern PART = Pattern.compile("(\\d+)([smhd])");

    private Durations() {
    }

    /** @throws IllegalArgumentException if the input isn't one or more {@code <number><s|m|h|d>} parts */
    public static long parse(String duration) {
        if (!FULL.matcher(duration).matches()) {
            throw new IllegalArgumentException("Invalid duration: " + duration);
        }
        long total = 0;
        Matcher part = PART.matcher(duration);
        try {
            while (part.find()) {
                long value = Long.parseLong(part.group(1));
                long unit = switch (part.group(2).charAt(0)) {
                    case 's' -> 1000L;
                    case 'm' -> 60 * 1000L;
                    case 'h' -> 60 * 60 * 1000L;
                    case 'd' -> 24 * 60 * 60 * 1000L;
                    default -> throw new IllegalArgumentException("Invalid duration: " + duration);
                };
                total = Math.addExact(total, Math.multiplyExact(value, unit));
            }
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException("Duration too long: " + duration);
        }
        return total;
    }

    /** Formats millis as e.g. {@code 1 day 2 hours}; anything not positive is {@code 0 seconds}. */
    public static String format(long millis) {
        if (millis <= 0) {
            return "0 seconds";
        }

        long days = millis / (1000 * 60 * 60 * 24);
        long hours = (millis % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60);
        long minutes = (millis % (1000 * 60 * 60)) / (1000 * 60);
        long seconds = (millis % (1000 * 60)) / 1000;

        StringBuilder sb = new StringBuilder();
        append(sb, days, "day");
        append(sb, hours, "hour");
        append(sb, minutes, "minute");
        if (seconds > 0 || sb.isEmpty()) {
            if (!sb.isEmpty()) sb.append(' ');
            sb.append(seconds).append(seconds == 1 ? " second" : " seconds");
        }
        return sb.toString();
    }

    private static void append(StringBuilder sb, long value, String unit) {
        if (value <= 0) return;
        if (!sb.isEmpty()) sb.append(' ');
        sb.append(value).append(' ').append(unit);
        if (value != 1) sb.append('s');
    }
}
