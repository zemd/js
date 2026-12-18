/**
 * Compatibility export for API client creation, built on `HttpClient` and `ResponseHandler`.
 *
 * @module legacy/endpoint
 */

import * as HttpClient from "../HttpClient.ts";
import * as Body from "../response/Body.ts";
import * as ResponseHandler from "../response/ResponseHandler.ts";

/** @deprecated Use `Body` decoders with `ResponseHandler.match` instead. */
export interface EndpointOptions {
  readonly parseResponse: "json" | "text" | false;
}

const decoders = {
  json: Body.json(),
  text: Body.text(),
  false: Body.raw(),
} as const;

/**
 * Creates an API client that applies common transformers before per-request transformers.
 * 2xx responses are decoded with `parseResponse` (204 returns the response); other statuses
 * reject with an `HttpError` of kind `status`.
 *
 * @deprecated Use `HttpClient.make` with `ResponseHandler.bind` and `ResponseHandler.match`.
 */
export const createEndpoint = (
  transformers: ReadonlyArray<HttpClient.Transformer>,
  options: EndpointOptions = { parseResponse: "json" },
  client: HttpClient.Type = globalThis.fetch,
) => {
  const handler = ResponseHandler.match({
    204: Body.raw(),
    "2xx": decoders[`${options.parseResponse}`],
  });
  return async <Result = Response>(
    url: string,
    endpointTransformers: ReadonlyArray<HttpClient.Transformer> = [],
  ): Promise<Result> => {
    const send = HttpClient.make(transformers.concat(endpointTransformers), client);
    const { data } = await ResponseHandler.bind(send, handler)(url);
    return data as Result;
  };
};
