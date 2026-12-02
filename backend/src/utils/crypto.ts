import crypto from "node:crypto";
import config from "../config.js";

const ALGORITHM = "aes-256-cbc";
const IV_LENGTH = 16; // AES block size

// Ensure key is 32 bytes (256 bits)
function getKey() {
  const key = config.secrets.encryptionKey;
  if (!key || key.length !== 32) {
    throw new Error(
      "Encryption key must be exactly 32 characters long. Please check config/secrets.toml",
    );
  }
  return Buffer.from(key);
}

export const encrypt = (text: string): string => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString("hex") + ":" + encrypted.toString("hex");
};

export const decrypt = (text: string): string => {
  const textParts = text.split(":");
  const ivPart = textParts.shift();
  if (!ivPart) throw new Error("Invalid encrypted text format");
  const iv = Buffer.from(ivPart, "hex");
  const encryptedText = Buffer.from(textParts.join(":"), "hex");
  const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
};
