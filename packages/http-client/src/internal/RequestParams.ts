/**
 * Accessors for the effective request properties of fetch parameters.
 *
 * @module internal/RequestParams
 */

import * as Validation from "./Validation.ts";

import type * as HttpClient from "../HttpClient.ts";

type Input = HttpClient.Params[0];
type Init = HttpClient.Params[1];

/** The request URL as a string. */
export const url = (input: Input): string => {
  return input instanceof Request ? input.url : input instanceof URL ? input.href : String(input);
};

/** The method fetch would use, defaulting to `GET`. */
export const method = (input: Input, init: Init): string => {
  return init?.method ?? (input instanceof Request ? input.method : "GET");
};

/** The abort signal fetch would use. */
export const signal = (input: Input, init: Init): AbortSignal | undefined => {
  return init?.signal ?? (input instanceof Request ? input.signal : undefined);
};

/**
 * Whether a thrown value cancelled the request: a `TimeoutError` or `AbortError` by name,
 * or the reason of the given aborted signal.
 */
export const cancellation = (
  error: unknown,
  signal?: AbortSignal | null,
): "timeout" | "aborted" | undefined => {
  const name =
    typeof error === "object" && error !== null && "name" in error ? error.name : undefined;
  if (name === "TimeoutError") {
    return "timeout";
  }
  if (name === "AbortError" || (signal?.aborted === true && Object.is(signal.reason, error))) {
    return "aborted";
  }
  return undefined;
};

/** A copy of the headers fetch would send: request options replace a Request's headers. */
export const headers = (input: Input, init: Init): Headers => {
  return new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
};

/** The body fetch would send: request options replace a Request's body. */
export const body = (input: Input, init: Init): unknown => {
  return init?.body ?? (input instanceof Request ? input.body : undefined) ?? undefined;
};

/** Whether a body can be sent again: streams can only be sent once. */
export const isReplayable = (value: unknown): boolean => {
  return !(
    (typeof ReadableStream !== "undefined" && value instanceof ReadableStream) ||
    (typeof value === "object" && value !== null && Symbol.asyncIterator in value)
  );
};

/** Resolves relative URLs against the document location when one exists. */
export const resolveUrl = (value: string): URL | undefined => {
  const base = (globalThis as { location?: { href?: string } }).location?.href;
  return URL.canParse(value, base) ? new URL(value, base) : undefined;
};

/** Whether fetch would reject these parameters before sending anything. */
export const isValid = ([input, init]: HttpClient.Params): boolean => {
  if (resolveUrl(url(input)) === undefined || !Validation.isMethod(method(input, init))) {
    return false;
  }
  try {
    headers(input, init);
    return true;
  } catch {
    return false;
  }
};

/**
 * Marks requests for redirect targets followed by `Redirect.make`. URL transformers leave them
 * unchanged. The value is the origin of the request that started the redirect chain.
 */
export const REDIRECT_HOP: unique symbol = Symbol("@zemd/http-client/redirect-hop");

/** The origin that started the redirect chain, or `undefined` if this is not a redirect hop. */
export const redirectOrigin = (init: Init): string | undefined => {
  const value = init === undefined ? undefined : (init as Record<symbol, unknown>)[REDIRECT_HOP];
  return typeof value === "string" ? value : undefined;
};

export const isRedirectHop = (init: Init): boolean => {
  return redirectOrigin(init) !== undefined;
};
