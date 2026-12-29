import type * as Runtime from "../Runtime.ts";

declare const Deno: { env: { get(name: string): string | undefined } };

export const getRuntimeKey = (): Runtime.Type => {
  return "deno";
};

export const read = (name: string): string | undefined => {
  return Deno.env.get(name);
};
