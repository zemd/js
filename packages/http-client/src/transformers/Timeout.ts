/**
 * Request timeouts combined with the caller's abort signal.
 *
 * @module transformers/Timeout
 */

import * as RequestParams from "../internal/RequestParams.ts";

import type * as HttpClient from "../HttpClient.ts";

/**
 * Creates a transformer that aborts the request with a `TimeoutError` after `ms` milliseconds.
 * An existing abort signal keeps working; whichever fires first aborts the request.
 * `Transport.make` and `ResponseHandler.bind` report the failure with kind `timeout`.
 *
 * The timer covers everything after this transformer, including reading the body with Fetch.
 * Place it before `Retry.make` for a total budget, or after it for a per-attempt limit.
 *
 * @param ms - The timeout in milliseconds.
 * @returns A transformer that forwards the request with a combined abort signal.
 * @throws {RangeError} If `ms` is negative or not finite.
 *
 * @example
 * ```ts
 * import { HttpClient, Retry, Timeout } from "@zemd/http-client";
 *
 * // At most 10s overall, and at most 3s per attempt.
 * const client = HttpClient.make([Timeout.make(10_000), Retry.make(), Timeout.make(3_000)]);
 * ```
 */
export const make = (ms: number): HttpClient.Transformer => {
  if (!Number.isFinite(ms) || ms < 0) {
    throw new RangeError("Timeout must be a non-negative finite number of milliseconds.", {
      cause: { received: ms },
    });
  }

  return async (fetchFn, ...params) => {
    const [input, init] = params;
    const timeout = AbortSignal.timeout(ms);
    const existing = RequestParams.signal(input, init);
    return fetchFn(input, {
      ...init,
      signal: existing === undefined ? timeout : AbortSignal.any([existing, timeout]),
    });
  };
};
