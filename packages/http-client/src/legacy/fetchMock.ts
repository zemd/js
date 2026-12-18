/**
 * Compatibility exports for the shared fetch mock and its types.
 *
 * @module legacy/fetchMock
 */

import * as FetchMock from "./mock/FetchMock.ts";

/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. */
export const fetchMock: typeof FetchMock.fetch = FetchMock.fetch;

/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. */
export const addEndpointMock: typeof FetchMock.register = FetchMock.register;

/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. */
export const clearEndpointMocks: typeof FetchMock.clear = FetchMock.clear;

/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. */
export type TMockPathname = FetchMock.Pathname;

/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. */
export type TMockMethod = FetchMock.Method;

/** @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. */
export type TMockImplementation = FetchMock.Implementation;
