const { LinkedPlayer } = require("../models");

function getBufferFromUUID(uuid) {
  const hex = uuid.replace(/-/g, "");
  return Buffer.from(hex, "hex");
}

function getFloodgateUUID(xuid) {
  const buffer = Buffer.alloc(16);
  buffer.writeBigUInt64BE(BigInt(xuid), 8);
  return buffer;
}

async function createGeyserLink(bedrockId, javaId, javaUsername) {
  await LinkedPlayer.upsert({
    bedrockId: getFloodgateUUID(bedrockId),
    javaUniqueId: getBufferFromUUID(javaId),
    javaUsername,
  });
}

module.exports = {
  getBufferFromUUID,
  getFloodgateUUID,
  createGeyserLink,
};
