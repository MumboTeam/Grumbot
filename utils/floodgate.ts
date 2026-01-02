import db from "../models/index.js";

const { LinkedPlayer } = db;

/**
 * Converts a standard string UUID (with or without dashes) into a binary Buffer.
 *
 * @param uuid - The UUID string to convert.
 * @returns A Buffer containing the 16-byte binary representation of the UUID.
 */
export function getBufferFromUUID(uuid: string): Buffer {
  const hex = uuid.replace(/-/g, "");
  return Buffer.from(hex, "hex");
}

/**
 * Generates a Floodgate-style UUID Buffer from a Bedrock XUID.
 * The XUID is written to the last 8 bytes of a zero-filled 16-byte buffer.
 *
 * @param xuid - The Xbox User ID (XUID) as a string.
 * @returns A 16-byte Buffer representing the Floodgate UUID.
 */
export function getFloodgateUUID(xuid: string): Buffer {
  const buffer = Buffer.alloc(16);
  buffer.writeBigUInt64BE(BigInt(xuid), 8);
  return buffer;
}

/**
 * Creates or updates a link between a Bedrock account and a Java account in the database.
 *
 * @param bedrockId - The Bedrock XUID.
 * @param javaId - The Java Edition UUID.
 * @param javaUsername - The Java Edition username.
 */
export async function createGeyserLink(
  bedrockId: string,
  javaId: string,
  javaUsername: string
) {
  await LinkedPlayer.upsert({
    bedrockId: getFloodgateUUID(bedrockId),
    javaUniqueId: getBufferFromUUID(javaId),
    javaUsername,
  });
}
