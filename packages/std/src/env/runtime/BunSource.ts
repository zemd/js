import * as Bindings from "./Bindings.ts";

import type * as Runtime from "../Runtime.ts";

declare const Bun: { env: Record<string, string | undefined> };

export const getRuntimeKey = (): Runtime.Type => {
  return "bun";
};

export const read = (name: string): string | undefined => {
  return Bindings.read(Bun.env, name);
};
