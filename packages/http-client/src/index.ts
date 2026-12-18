/**
 * Public namespace exports and compatibility aliases for the HTTP client package.
 *
 * @module index
 */

export * as HttpClient from "./HttpClient.ts";
export * as HttpError from "./HttpError.ts";
export * as Transport from "./Transport.ts";
export * as Body from "./response/Body.ts";
export * as ResponseHandler from "./response/ResponseHandler.ts";
/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. Removed in the next major release. */
export * as FetchMock from "./legacy/mock/FetchMock.ts";
export * as RequestTransformer from "./transformers/RequestTransformer.ts";
export * as UrlTransformer from "./transformers/UrlTransformer.ts";
export * as Retry from "./transformers/Retry.ts";
export * as Cache from "./transformers/Cache.ts";
export * as Debug from "./transformers/Debug.ts";
export * as Timeout from "./transformers/Timeout.ts";
export * as Redirect from "./transformers/Redirect.ts";

// Deprecated flat API aliases retained for compatibility (see ./legacy). Use the namespaces above.
export type {
  Fetch,
  FetchParams,
  FetchTransformer,
  TFetchFn,
  TFetchFnParams,
  TFetchTransformer,
} from "./legacy/type.ts";
export { compose } from "./legacy/compose.ts";
export { createEndpoint } from "./legacy/endpoint.ts";
export {
  method,
  header,
  json,
  body,
  prefix,
  query,
  pathSegment,
  retry,
  cache,
  debug,
  type TShouldRetry,
  type DebugRequest,
  type DebugLogger,
} from "./legacy/transformers.ts";
export {
  fetchMock,
  addEndpointMock,
  clearEndpointMocks,
  type TMockPathname,
  type TMockMethod,
  type TMockImplementation,
} from "./legacy/fetchMock.ts";
