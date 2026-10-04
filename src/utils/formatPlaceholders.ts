/**
 * Replaces placeholders in a string with values from a data object.
 *
 * Placeholders are defined using curly braces, e.g. `{key}`.
 * If a key is found in the data object, the placeholder is replaced with the corresponding value.
 * If the key is not found, the placeholder is left as is.
 *
 * @param str The string containing placeholders.
 * @param data An object where keys match the placeholders (without braces) and values are the replacements.
 * @returns The formatted string with placeholders replaced.
 *
 * @example
 * formatPlaceholders("Hello {name}!", { name: "World" }); // "Hello World!"
 * formatPlaceholders("Level {level}", { level: "5" }); // "Level 5"
 * formatPlaceholders("Missing {key}", {}); // "Missing {key}"
 */
export default function formatPlaceholders(
  str: string,
  data: Record<string, string>,
) {
  return str.replace(/\{(\w+)\}/g, (_, key) => data[key] ?? `{${key}}`);
}
