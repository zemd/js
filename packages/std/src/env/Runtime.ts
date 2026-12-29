export type Type = "node" | "deno" | "bun" | "workerd" | "fastly" | "edge-light" | "other";

const knownUserAgents: ReadonlyMap<Type, string> = new Map([
  ["deno", "Deno"],
  ["bun", "Bun"],
  ["workerd", "Cloudflare-Workers"],
  ["node", "Node.js"],
]);

/** Return the identifying prefix when a runtime has a known user agent. */
export const getUserAgentPrefix = (runtime: Type): string | undefined => {
  return knownUserAgents.get(runtime);
};

/** Identify a runtime by prefix, leaving other detection methods available on a miss. */
export const fromUserAgent = (
  userAgent: string | undefined = globalThis.navigator?.userAgent,
): Type | undefined => {
  if (typeof userAgent !== "string") {
    return undefined;
  }
  for (const [runtime, prefix] of knownUserAgents) {
    if (userAgent.startsWith(prefix)) {
      return runtime;
    }
  }
  return undefined;
};

export const checkUserAgentEquals = (platform: string): boolean => {
  const userAgent = globalThis.navigator?.userAgent;
  return typeof userAgent === "string" && userAgent.startsWith(platform);
};
