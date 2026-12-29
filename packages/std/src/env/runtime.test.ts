import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as Public from "./index.ts";
import * as Runtime from "./Runtime.ts";

void describe("Runtime", () => {
  void it("identifies user agents with version suffixes", () => {
    const prefixes: ReadonlyArray<[Runtime.Type, string]> = [
      ["node", "Node.js"],
      ["deno", "Deno"],
      ["bun", "Bun"],
      ["workerd", "Cloudflare-Workers"],
    ];

    for (const [runtime, prefix] of prefixes) {
      assert.equal(Runtime.getUserAgentPrefix(runtime), prefix);
      assert.equal(Runtime.fromUserAgent(prefix), runtime);
      assert.equal(Runtime.fromUserAgent(`${prefix}/1.2.3`), runtime);
    }
  });

  void it("leaves unrecognized user agents available for fallback detection", () => {
    assert.equal(Runtime.fromUserAgent(""), undefined);
    assert.equal(Runtime.fromUserAgent("Mozilla/5.0 (Node.js)"), undefined);
    assert.equal(Runtime.getUserAgentPrefix("edge-light"), undefined);
    assert.equal(Runtime.getUserAgentPrefix("fastly"), undefined);
    assert.equal(Runtime.getUserAgentPrefix("other"), undefined);
  });

  void it("exposes user-agent helpers only through Runtime", () => {
    assert.equal(Public.Runtime, Runtime);
    assert.equal("Runtime" in Public.Env, false);
    assert.equal("checkUserAgentEquals" in Public.Env, false);
  });

  void it("keeps the user-agent lookup table private", () => {
    for (const api of [Public, Public.Env, Public.Runtime]) {
      assert.equal("knownUserAgents" in api, false);
    }
  });
});
