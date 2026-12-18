/**
 * Classifies transport failures into `HttpError`s and records request details on responses.
 *
 * @module Transport
 */

import * as Failures from "./internal/Failures.ts";

import type * as HttpClient from "./HttpClient.ts";

/**
 * Wraps a client so that its failures reject with native errors whose `cause` is an `HttpError`
 * failure, and so that its responses remember the request that produced them. Errors that
 * already carry an `HttpError` cause pass through unchanged.
 *
 * `HttpClient.make` and `ResponseHandler.bind` apply it for you; use it directly to classify the
 * failures of any other fetch-compatible function. A `TypeError` is reported as `network` (or
 * `invalidRequest` when the parameters are invalid or `AddressGuard` blocked the address),
 * cancellations as `timeout` or `aborted`, and anything else as `unexpected`.
 *
 * @param [client=globalThis.fetch] - The client to wrap.
 * @returns A fetch-compatible client.
 *
 * @example
 * ```ts
 * import { HttpError, Transport } from "@zemd/http-client";
 *
 * const client = Transport.make(fetch);
 * try {
 *   await client("https://example.com");
 * } catch (error) {
 *   if (HttpError.is(error, "network")) console.warn("offline");
 * }
 * ```
 */
export const make = (client: HttpClient.Type = globalThis.fetch): HttpClient.Type => {
  return Failures.guard(client, "transport");
};
