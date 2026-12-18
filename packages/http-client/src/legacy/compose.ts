/**
 * Compatibility export for creating a client from an ordered transformer list.
 *
 * @module legacy/compose
 */

import type * as HttpClient from "../HttpClient.ts";

/**
 * Unlike `HttpClient.make`, it does not wrap the client or the transformers with `Transport`,
 * so failures keep their original errors.
 *
 * @deprecated Use `HttpClient.make` instead.
 */
export const compose: typeof HttpClient.make = (transformers, client = globalThis.fetch) => {
  return transformers.reduceRight<HttpClient.Type>((nextClient, transformer) => {
    return async (...params) => {
      return transformer(nextClient, ...params);
    };
  }, client);
};
