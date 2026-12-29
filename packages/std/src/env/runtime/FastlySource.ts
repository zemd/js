import * as Fastly from "fastly:env";

import type * as Runtime from "../Runtime.ts";

export const getRuntimeKey = (): Runtime.Type => {
  return "fastly";
};

export const read = (name: string): string | undefined => {
  return Fastly.env(name);
};
