/**
 * Build configuration for the HTTP client ESM bundles and type declarations.
 * Each entry is bundled separately so that declarations never reference shared chunks.
 *
 * @module tsdown.config
 */

import { defineConfig, type UserConfig } from "tsdown";

const entry = (file: string): UserConfig => {
  return {
    entry: [file],
    format: ["esm"],
    dts: true,
    minify: true,
    clean: false,
  };
};

const config: UserConfig[] = defineConfig([entry("src/index.ts"), entry("src/node.ts")]);

export default config;
