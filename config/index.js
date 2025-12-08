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
console.log("appConfigPath exists?", fs.existsSync(appConfigPath));
console.log("secretsPath exists?", fs.existsSync(secretsPath));
const config = loadTomlIfExists(appConfigPath);
const secrets = loadTomlIfExists(secretsPath);
console.log("Loaded secrets:", secrets);


module.exports = {
  ...config,
  secrets: {
    ...secrets,
  },
};
