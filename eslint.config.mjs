import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // s2, copied in one folder to read (scripts/s2engine/mirror.mjs): the real files are linted where they live.
    "app/(s2engine)/kit/s2engine/_s2/**",
  ]),
]);

export default eslintConfig;
