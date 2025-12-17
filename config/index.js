const fs = require("node:fs");
const path = require("node:path");
const toml = require("@iarna/toml");

function loadTomlIfExists(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  return toml.parse(raw);
}

const appConfigPath = path.join(__dirname, "config.toml");
const secretsPath = path.join(__dirname, "secrets.toml");
const config = loadTomlIfExists(appConfigPath);
const secrets = loadTomlIfExists(secretsPath);


module.exports = {
  ...config,
  secrets: {
    ...secrets,
  },
};
