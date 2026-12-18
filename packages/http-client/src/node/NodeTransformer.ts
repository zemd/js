/**
 * Node.js-specific request transformers.
 *
 * @module node/NodeTransformer
 */

import * as RequestTransformer from "../transformers/RequestTransformer.ts";

import type * as HttpClient from "../HttpClient.ts";

/**
 * An undici dispatcher, such as an `Agent`, `Pool`, or `ProxyAgent`. Typed loosely so that
 * any undici version can be used with the global `fetch`.
 */
export type Dispatcher = object;

/**
 * Creates a transformer that sends requests through an undici dispatcher, for example to
 * configure connection pooling, proxies, TLS, or `AddressGuard.lookup`.
 *
 * @param dispatcher - The undici dispatcher passed as the `dispatcher` request option.
 * @returns A transformer that sets the dispatcher.
 *
 * @example
 * ```ts
 * import { Agent } from "undici";
 * import { AddressGuard, NodeTransformer } from "@zemd/http-client/node";
 *
 * const agent = new Agent({ connect: { lookup: AddressGuard.lookup() } });
 * const transformer = NodeTransformer.setDispatcher(agent);
 * ```
 */
export const setDispatcher = (dispatcher: Dispatcher): HttpClient.Transformer => {
  return RequestTransformer.mergeInit({ dispatcher } as RequestInit);
};
