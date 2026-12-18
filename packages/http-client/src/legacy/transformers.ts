/**
 * Deprecated flat aliases for the transformer namespaces.
 *
 * @module legacy/transformers
 */

import * as RequestParams from "../internal/RequestParams.ts";
import * as Cache from "../transformers/Cache.ts";
import * as Debug from "../transformers/Debug.ts";
import * as RequestTransformer from "../transformers/RequestTransformer.ts";
import * as Retry from "../transformers/Retry.ts";
import * as UrlTransformer from "../transformers/UrlTransformer.ts";

import type * as HttpClient from "../HttpClient.ts";

/** @deprecated Use `RequestTransformer.setMethod` instead. */
export const method: typeof RequestTransformer.setMethod = RequestTransformer.setMethod;

/** @deprecated Use `RequestTransformer.appendHeader` instead. */
export const header: typeof RequestTransformer.appendHeader = RequestTransformer.appendHeader;

/** @deprecated Use `RequestTransformer.jsonContentType` instead. */
export const json: typeof RequestTransformer.jsonContentType = RequestTransformer.jsonContentType;

/** @deprecated Use `RequestTransformer.setBody` instead. */
export const body: typeof RequestTransformer.setBody = RequestTransformer.setBody;

const prefixUrl = (input: HttpClient.Params[0], value: string): HttpClient.Params[0] => {
  if (typeof input === "string" && !URL.canParse(input)) {
    return `${value}${input}`;
  }
  const url = new URL(input instanceof Request ? input.url : input);
  url.pathname = `${value}${url.pathname}`;
  if (input instanceof Request) {
    return new Request(url, input);
  }
  return input instanceof URL ? url : url.href;
};

/**
 * Prepends `value` to the pathname of absolute URLs, and to relative URL strings as a whole,
 * without inserting a separator.
 *
 * @deprecated Use `UrlTransformer.baseUrl` for API roots and `UrlTransformer.prependPath` for
 * path prefixes instead.
 */
export const prefix = (value: string): HttpClient.Transformer => {
  return async (fetchFn, ...params) => {
    const [input, init] = params;
    if (RequestParams.isRedirectHop(init)) {
      return fetchFn(...params);
    }
    return fetchFn(prefixUrl(input, value), init);
  };
};

/** @deprecated Use `UrlTransformer.appendQuery` instead. */
export const query: typeof UrlTransformer.appendQuery = UrlTransformer.appendQuery;

/** @deprecated Use `UrlTransformer.encodePathSegment` instead. */
export const pathSegment: typeof UrlTransformer.encodePathSegment =
  UrlTransformer.encodePathSegment;

/**
 * Creates a retry transformer from options, or from positional arguments: the maximum number of
 * retries, the base delay, a fixed multiplier (constant delay) or a backoff function, and the
 * retry predicate.
 *
 * @deprecated Use `Retry.make` with an options object instead.
 */
export function retry(options?: Retry.Options): HttpClient.Transformer;
/** @deprecated Use `Retry.make` with an options object instead. */
export function retry(
  maxRetries: number,
  delay?: number,
  backoffFactor?: number | Retry.Backoff,
  shouldRetry?: Retry.ShouldRetry,
): HttpClient.Transformer;
export function retry(
  optionsOrMaxRetries: Retry.Options | number = {},
  delay?: number,
  backoffFactor?: number | Retry.Backoff,
  shouldRetry?: Retry.ShouldRetry,
): HttpClient.Transformer {
  if (typeof optionsOrMaxRetries !== "number") {
    return Retry.make(optionsOrMaxRetries);
  }
  return Retry.make({
    maxRetries: optionsOrMaxRetries,
    ...(delay === undefined ? {} : { delay }),
    ...(backoffFactor === undefined
      ? {}
      : {
          backoff:
            typeof backoffFactor === "number"
              ? () => {
                  return backoffFactor;
                }
              : backoffFactor,
        }),
    ...(shouldRetry === undefined ? {} : { shouldRetry }),
  });
}

/** @deprecated Use `Retry.ShouldRetry` instead. */
export type TShouldRetry = Retry.ShouldRetry;

/** @deprecated Use `Cache.make` instead. */
export const cache: typeof Cache.make = Cache.make;

/** @deprecated Use `Debug.make` instead. */
export const debug: typeof Debug.make = Debug.make;

/** @deprecated Use `Debug.RequestMetadata` instead. */
export type DebugRequest = Debug.RequestMetadata;

/** @deprecated Use `Debug.Logger` instead. */
export type DebugLogger = Debug.Logger;
