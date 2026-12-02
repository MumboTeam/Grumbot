import config from "../config.js";
import { spawn } from "node:child_process";
import { BACKEND_DIR } from "../utils/paths.js";

const cmd = process.argv[2] || "db:migrate";
const { secrets } = config;

const url = `${secrets.db_dialect}://${secrets.db_user}:${encodeURIComponent(secrets.db_password)}@${secrets.db_host}/${secrets.db_database}`;

console.log(`Using connection: ${secrets.db_host}/${secrets.db_database}`);
console.log(`Running: npx sequelize-cli ${cmd}`);

const child = spawn("npx", ["sequelize-cli", cmd, "--url", url], {
  cwd: BACKEND_DIR,
  stdio: "inherit",
});

child.on("close", (code) => {
  process.exit(code);
});
