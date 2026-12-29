import * as Bindings from "./Bindings.ts";

// Some hosts expose only a subset of the Node process API.
const host = globalThis as {
  process?: {
    env?: Record<string, unknown>;
    release?: { name?: string };
  };
};

export const isNode = (): boolean => {
  return host.process?.release?.name === "node";
};

export const read = (name: string): string | undefined => {
  return Bindings.read(host.process?.env, name);
};
