import * as Workers from "cloudflare:workers";
import * as Bindings from "./Bindings.ts";

import type * as Runtime from "../Runtime.ts";

export const getRuntimeKey = (): Runtime.Type => {
  return "workerd";
};

export const read = (name: string): string | undefined => {
  return Bindings.read(Workers.env, name);
};
