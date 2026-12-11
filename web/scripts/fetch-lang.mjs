// Downloads Minecraft's en_us.json from Mojang and keeps the stat.* keys in lib/en_us.min.json.
// Runs before `dev` and `build`. It does nothing if the file already exists, so delete the file after changing MC_VERSION.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const MC_VERSION = "26.3";
const MANIFEST_URL =
  "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
const LANG_ENTRY = "assets/minecraft/lang/en_us.json";
const OUT = path.join(import.meta.dirname, "..", "lib", "en_us.min.json");

async function get(url, as) {
  const res = await fetch(url);
  if (!res.ok)
    throw new Error(`${res.status} ${res.statusText} fetching ${url}`);
  return as === "json" ? res.json() : Buffer.from(await res.arrayBuffer());
}

// Reads one file out of a zip (the client jar) without extracting the rest.
function readZipEntry(zip, name) {
  const eocd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("Client jar is not a valid zip");
  const count = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);

  for (let i = 0; i < count; i++) {
    const method = zip.readUInt16LE(p + 10);
    const compressedSize = zip.readUInt32LE(p + 20);
    const nameLen = zip.readUInt16LE(p + 28);
    const extraLen = zip.readUInt16LE(p + 30);
    const commentLen = zip.readUInt16LE(p + 32);
    const localHeader = zip.readUInt32LE(p + 42);

    if (zip.toString("utf8", p + 46, p + 46 + nameLen) === name) {
      const start =
        localHeader +
        30 +
        zip.readUInt16LE(localHeader + 26) +
        zip.readUInt16LE(localHeader + 28);
      const data = zip.subarray(start, start + compressedSize);
      return method === 0 ? data : zlib.inflateRawSync(data);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`${name} not found in client jar`);
}

// An empty "{}" is left by a failed download, so try again in that case.
if (fs.existsSync(OUT) && fs.statSync(OUT).size > 2) process.exit(0);

try {
  const manifest = await get(MANIFEST_URL, "json");
  const version = manifest.versions.find((v) => v.id === MC_VERSION);
  if (!version)
    throw new Error(
      `Minecraft ${MC_VERSION} not found in Mojang's version manifest`,
    );

  const { downloads } = await get(version.url, "json");
  console.log(
    `Downloading Minecraft ${MC_VERSION} client jar for stat names...`,
  );
  const lang = JSON.parse(
    readZipEntry(await get(downloads.client.url), LANG_ENTRY).toString("utf8"),
  );

  const stats = Object.fromEntries(
    Object.entries(lang).filter(([key]) => key.startsWith("stat.")),
  );
  fs.writeFileSync(OUT, JSON.stringify(stats));
  console.log(
    `Wrote ${Object.keys(stats).length} stat names to ${path.relative(process.cwd(), OUT)}`,
  );
} catch (err) {
  // Unknown keys fall back to a readable name in statTranslation.ts, so don't fail the build over this.
  console.warn(
    `Warning: couldn't fetch Minecraft stat names (${err.message}). Using fallback names.`,
  );
  fs.writeFileSync(OUT, "{}");
}
