import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "playwright/test";

const source = await readFile(new URL("../../dist/env.mjs", import.meta.url), "utf8");

test("the fallback works without runtime globals or host modules", async ({ page }) => {
  const result = await page.evaluate(async (code) => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    try {
      const Public = (await import(url)) as typeof import("./index.ts");
      return {
        runtime: Public.Env.getRuntimeKey(),
        missing: Public.Env.optional("MISSING") === undefined,
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }, source);
  assert.deepEqual(result, { runtime: "other", missing: true });
});
