import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Resolves consistently from both backend/src/utils and backend/dist/utils regardless of cwd
export const BACKEND_DIR = path.resolve(__dirname, "../..");
export const ROOT_DIR = path.resolve(BACKEND_DIR, "..");
