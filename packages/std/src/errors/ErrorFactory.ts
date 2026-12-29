import type * as Cause from "./Cause.ts";

export type From = ((...args: never[]) => unknown) | (abstract new (...args: never[]) => unknown);

type ErrorCtor<T extends Error> = new (message: string, options?: ErrorOptions) => T;

/** Hide the factory from stack traces on engines that support it. */
export const create = <T extends Error>(
  cls: ErrorCtor<T>,
  from: From,
  message: string,
  cause?: Cause.Type,
): T => {
  const error = new cls(message, cause === undefined ? undefined : { cause });
  if ("captureStackTrace" in Error && typeof Error.captureStackTrace === "function") {
    Error.captureStackTrace(error, from);
  }
  return error;
};
