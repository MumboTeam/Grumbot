import translations from "./en_us.min.json";

export function translateStatKey(key: string): string {
  const langKey = `stat.${key.replace(":", ".")}`;
  const hit = (translations as Record<string, string>)[langKey];
  if (hit) return hit;

  return key.replace(/^.*:/, "").replaceAll("_", " ");
}
