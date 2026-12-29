import { resolve } from "node:path";
import { defineConfig, type UserConfig } from "tsdown";

const entries = {
  dom: "src/dom/index.ts",
  env: "src/env/index.ts",
  errors: "src/errors/index.ts",
  invariant: "src/invariant/index.ts",
  numbers: "src/numbers/index.ts",
  objects: "src/objects/index.ts",
  predicate: "src/predicate/index.ts",
  promises: "src/promises/index.ts",
  types: "src/types/index.ts",
};

const common: UserConfig = {
  format: ["esm"],
  minify: true,
  target: false,
  dts: false,
};

// Only the source of a setting varies. All conditions share one public declaration.
const envEntry = (runtime: string, source: string): UserConfig => {
  return {
    ...common,
    entry: { [`env.${runtime}`]: entries.env },
    alias: { "./runtime/Source.ts": resolve(import.meta.dirname, `src/env/runtime/${source}.ts`) },
    deps: { neverBundle: ["cloudflare:workers", "fastly:env"] },
  };
};

const config: UserConfig[] = defineConfig([
  { ...common, entry: entries, dts: { dtsOnly: true } },
  // Keep each JavaScript module self-contained for single-file browser imports.
  ...Object.entries(entries).map(([name, path]): UserConfig => {
    return { ...common, entry: { [name]: path } };
  }),
  envEntry("workerd", "WorkerdSource"),
  envEntry("fastly", "FastlySource"),
  envEntry("deno", "DenoSource"),
  envEntry("bun", "BunSource"),
  envEntry("edge-light", "EdgeLightSource"),
  envEntry("node", "NodeSource"),
]);

export default config;
