import type * as Runtime from "../Runtime.ts";

export { read } from "./Process.ts";

export const getRuntimeKey = (): Runtime.Type => {
  return "edge-light";
};
