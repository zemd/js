/**
 * Request metadata logging with credential redaction.
 *
 * @module transformers/Debug
 */

import * as Redact from "../internal/Redact.ts";
import * as RequestParams from "../internal/RequestParams.ts";

import type * as HttpClient from "../HttpClient.ts";

const redactHeaders = (headers: Headers): Readonly<Record<string, string>> => {
  const redacted: Record<string, string> = {};
  for (const [key, value] of headers.entries()) {
    redacted[key] = Redact.SENSITIVE_FIELD.test(key) ? Redact.REDACTED : value;
  }
  return redacted;
};

/** Request metadata passed to a debug logger, with matching credential fields redacted. */
export interface RequestMetadata {
  /** Whether a body is present in the input request or request options. */
  readonly bodyPresent: boolean;
  /** Headers from the request options or input Request, with sensitive values redacted. */
  readonly headers: Readonly<Record<string, string>>;
  /** The method from request options or the input Request, defaulting to `GET`. */
  readonly method: string;
  /** The URL with user information and recognized credential parameters redacted. */
  readonly url: string;
}

/**
 * Receives sanitized request metadata synchronously before the request is forwarded.
 *
 * @param request - The sanitized method, URL, headers, and body-presence flag.
 */
export type Logger = (request: RequestMetadata) => void;

const getRequestMetadata = ([input, init]: HttpClient.Params): RequestMetadata => {
  return {
    bodyPresent: RequestParams.body(input, init) !== undefined,
    headers: redactHeaders(RequestParams.headers(input, init)),
    method: RequestParams.method(input, init),
    url: Redact.url(RequestParams.url(input)),
  };
};

const consoleDebug: Logger = (request) => {
  console.debug(JSON.stringify(request, null, 2));
};

/**
 * Creates a transformer that logs sanitized request metadata before forwarding the request.
 * URL user information and recognized credential fields in URLs and headers are redacted.
 * Request bodies are never included in the metadata. Logger failures reject the request promise.
 *
 * @param [logger] - The synchronous metadata logger. Defaults to JSON-formatted console.debug output.
 * @returns A transformer that logs the sanitized metadata and delegates to the next client.
 *
 * @example
 * ```ts
 * import { Debug, HttpClient } from "@zemd/http-client";
 *
 * const client = HttpClient.make([
 *   Debug.make((request) => console.debug(request.method, request.url)),
 * ]);
 * ```
 */
export const make = (logger: Logger = consoleDebug): HttpClient.Transformer => {
  return async (fetchFn, ...params) => {
    logger(getRequestMetadata(params));
    return fetchFn(...params);
  };
};
