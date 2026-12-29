import * as Runtime from "../Runtime.ts";
import * as DenoSource from "./DenoSource.ts";
import * as Process from "./Process.ts";

// Direct source imports and bundlers without runtime conditions use feature detection.
export const getRuntimeKey = (): Runtime.Type => {
  const runtime = Runtime.fromUserAgent();
  if (runtime !== undefined) {
    return runtime;
  }
  if ("EdgeRuntime" in globalThis) {
    return "edge-light";
  }
  if ("fastly" in globalThis) {
    return "fastly";
  }
  return Process.isNode() ? "node" : "other";
};

export const read = (name: string): string | undefined => {
  if ("Deno" in globalThis && getRuntimeKey() === "deno") {
    return DenoSource.read(name);
  }
  return Process.read(name);
};
