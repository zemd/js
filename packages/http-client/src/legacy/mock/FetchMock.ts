/**
 * Fetch-compatible responses backed by a shared mock endpoint registry.
 *
 * @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. `FetchMock` will be removed in the next major release.
 * @module legacy/mock/FetchMock
 */

import * as Registry from "./Registry.ts";

import type * as HttpClient from "../../HttpClient.ts";
import type * as PathnameModule from "./Pathname.ts";

/** @deprecated Match request URLs inside a fetch-compatible stub instead. `FetchMock` will be removed in the next major release. */
export type Pathname = PathnameModule.Type;

/** @deprecated Read the method inside a fetch-compatible stub instead. `FetchMock` will be removed in the next major release. */
export type Method = Registry.Method;

/** @deprecated Implement `HttpClient.Type` and pass it to `HttpClient.make` instead. `FetchMock` will be removed in the next major release. */
export type Implementation = Registry.Implementation;

const registry = Registry.make();

const getUrl = (input: HttpClient.Params[0]): URL => {
  if (input instanceof URL) {
    return input;
  }
  return new URL(typeof input === "string" ? input : input.url);
};

/**
 * Fetches a response from the shared mock registry.
 * Returned Response objects are preserved; other results are encoded as JSON.
 * Failures in mock implementations or JSON serialization produce a 500 response.
 *
 * @param input - An absolute URL string, URL object, or Request.
 * @param [options] - Request options passed to the mock implementation.
 * @returns A promise for the mock response or a 500 response on implementation failure.
 * @throws {TypeError} The returned promise rejects if the input URL cannot be parsed.
 * @throws {Error} The returned promise rejects if no registration matches the request.
 * @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. `FetchMock` will be removed in the next major release.
 *
 * @example
 * ```ts
 * import { HttpClient, UrlTransformer } from "@zemd/http-client";
 *
 * // Replacement: any fetch-compatible function can act as the base client.
 * const stub: HttpClient.Type = async () => Response.json([{ name: "Ada" }]);
 * const client = HttpClient.make([
 *   UrlTransformer.baseUrl("https://example.com"),
 * ], stub);
 * ```
 */
export const fetch: HttpClient.Type = async (input, options) => {
  const method = (
    options?.method ?? (input instanceof Request ? input.method : "GET")
  ).toUpperCase();
  const url = getUrl(input);
  const implementation = Registry.find(
    registry,
    [`${url.origin}${url.pathname}`, url.pathname],
    method,
  );

  if (!implementation) {
    throw new Error("No mock data available for this endpoint.");
  }

  try {
    const result = await implementation(url, options);
    if (result instanceof Response) {
      return result;
    }

    return Response.json(result, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    // eslint-disable-next-line @typescript-eslint/no-base-to-string
    console.error(`Error in mock implementation for the URL: ${input.toString()}`, error);
    return Response.json(
      { error: "Internal Server Error" },
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};

/**
 * Registers or replaces a mock for a method and pathname in the shared registry.
 * Strings match exactly. Regular expressions must match the entire pathname or origin plus pathname.
 *
 * @param pathname - An exact pathname, origin plus pathname, or regular expression.
 * @param method - The HTTP method to match.
 * @param implementation - A function returning response data or a Response, synchronously or asynchronously.
 * @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. `FetchMock` will be removed in the next major release.
 */
export const register = (
  pathname: PathnameModule.Type,
  method: Registry.Method,
  implementation: Registry.Implementation,
): void => {
  Registry.register(registry, pathname, method, implementation);
};

/**
 * Clears all registrations in the shared mock registry.
 *
 * @deprecated Pass a fetch-compatible stub to `HttpClient.make` instead. `FetchMock` will be removed in the next major release.
 */
export const clear = (): void => {
  Registry.clear(registry);
};
