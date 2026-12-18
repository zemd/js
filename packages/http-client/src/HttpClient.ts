/**
 * Fetch-compatible client types and ordered transformer composition.
 *
 * @module HttpClient
 */

import * as Failures from "./internal/Failures.ts";
import * as Transport from "./Transport.ts";

/** A function compatible with the native Fetch API. */
export type Type = typeof globalThis.fetch;

/** The input and optional request options accepted by an HTTP client. */
export type Params = Parameters<Type>;

/**
 * A request or response transformation that delegates to the next HTTP client.
 *
 * @param client - The next client in the transformer chain.
 * @param params - The request input and optional request options.
 * @returns A promise for the response produced by the transformer chain.
 */
export type Transformer = (client: Type, ...params: Params) => ReturnType<Type>;

/**
 * Creates a fetch-compatible client that applies transformers in the listed order.
 *
 * Every failure rejects with an `HttpError` cause. The underlying client is wrapped with
 * `Transport.make`, so its failures are classified precisely and responses remember the final
 * request. The composed client is wrapped too, so failures raised by transformers are reported
 * as `timeout` or `aborted` for cancellations, `invalidRequest` for invalid parameters, and
 * `unexpected` otherwise.
 *
 * @param transformers - The transformers to apply in order.
 * @param [client=globalThis.fetch] - The underlying client.
 * @returns The composed client.
 *
 * @example
 * ```ts
 * import { HttpClient, RequestTransformer } from "@zemd/http-client";
 *
 * const post = HttpClient.make([
 *   RequestTransformer.setMethod("POST"),
 *   RequestTransformer.jsonContentType(),
 * ]);
 * ```
 */
export const make = (
  transformers: ReadonlyArray<Transformer>,
  client: Type = globalThis.fetch,
): Type => {
  const composed = transformers.reduceRight<Type>((nextClient, transformer) => {
    return async (...params) => {
      return transformer(nextClient, ...params);
    };
  }, Transport.make(client));
  return Failures.guard(composed, "chain");
};
