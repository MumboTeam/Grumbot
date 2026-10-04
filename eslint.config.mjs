// @ts-check

import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  {
    basePath: "src",
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
  },
  {
    ignores: ["**/node_modules/**", "**/.next/**"],
  },
);
