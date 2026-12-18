import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["eslint", "unicorn", "oxc", "import"],
  jsPlugins: [],
  options: {
    typeAware: true,
    typeCheck: true,
    maxWarnings: 10,
  },
  // The correctness category also enables rules from plugins added by overrides.
  categories: { correctness: "error" },
  // Runtime globals are scoped per package below; only ECMAScript builtins are global.
  env: { builtin: true },
  rules: {
    "arrow-body-style": ["error", "always"],
    curly: ["error", "all"],
    "import/no-commonjs": "error",
    "no-undef": "error",
    "unicorn/no-process-exit": "error",
  },
  overrides: [
    // Isomorphic libraries: only globals available in both Node.js and browsers.
    {
      files: [
        "packages/color/**",
        "packages/http-client/**",
        "packages/logtown/**",
        "packages/logtown-hono/**",
        "packages/openapi/**",
        "packages/std/**",
        "http-clients/*/**",
      ],
      env: { "shared-node-browser": true },
    },
    // Browser-only code.
    {
      files: ["packages/std/src/dom/**"],
      env: { browser: true },
    },
    // Node.js-only packages, entry points, and tooling (tests, benchmarks, scripts, configs).
    {
      files: [
        "packages/testing/**",
        "packages/http-client/src/node/**",
        "internal/*/**",
        "integrations/*/**",
        "**/*.{test,spec,bench}.ts",
        "**/benchmarks/**",
        "**/scripts/**",
        "**/*.config.ts",
      ],
      env: { node: true },
    },
    // CLI tooling that sets its own exit codes.
    {
      files: ["internal/gha/**"],
      rules: {
        "unicorn/no-process-exit": "off",
      },
    },
    // {
    //   files: ["**/*.{ts,tsx,mts,cts}"],
    //   plugins: ["typescript"],
    //   rules: {
    //     "typescript/no-explicit-any": "error",
    //   },
    // },
  ],
});
