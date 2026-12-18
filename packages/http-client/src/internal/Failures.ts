/**
 * Builds native errors with `HttpError` causes, their redacted messages, and the client wrapper
 * that classifies failures.
 *
 * @module internal/Failures
 */

import * as HttpError from "../HttpError.ts";
import * as Metadata from "./Metadata.ts";
import * as Redact from "./Redact.ts";
import * as RequestParams from "./RequestParams.ts";

import type * as HttpClient from "../HttpClient.ts";

/** The `code` of errors raised by `AddressGuard` for blocked addresses. */
export const BLOCKED_CODE = "ERR_ADDRESS_BLOCKED";

/** A native Error whose cause is a branded `HttpError` failure. */
export const error = <K extends HttpError.Kind>(
  message: string,
  options: HttpError.Options<K>,
): HttpError.Type<K> => {
  return new Error(message, { cause: HttpError.make(options) }) as HttpError.Type<K>;
};

/** The method and redacted URL of a request, e.g. `GET https://example.com/users`. */
export const target = (request: Metadata.RequestMetadata): string => {
  return `${request.method} ${Redact.url(request.url)}`;
};

/**
 * The request that produced a response and the response status and content type, e.g.
 * `GET https://example.com/users (status: 404 Not Found, Content-Type: application/json)`.
 */
export const describe = (response: Response): string => {
  const request = Metadata.read(Metadata.requests, response);
  const url = response.url || request?.url || "";
  const statusText = response.statusText ? ` ${response.statusText}` : "";
  const contentType = response.headers.get("Content-Type") ?? "missing";
  const summary = `(status: ${response.status}${statusText}, Content-Type: ${contentType})`;
  return request === undefined
    ? `${Redact.url(url)} ${summary}`
    : `${target({ method: request.method, url })} ${summary}`;
};

/**
 * Whether an error's `cause` chain, including the `cause.originalError` of `HttpError` failures,
 * holds an error raised by `AddressGuard` for a blocked address.
 */
export const isBlocked = (value: unknown): boolean => {
  const seen = new Set<unknown>();
  let current = value;
  while (typeof current === "object" && current !== null && !seen.has(current)) {
    if ("code" in current && current.code === BLOCKED_CODE) {
      return true;
    }
    seen.add(current);
    current =
      "cause" in current
        ? current.cause
        : "originalError" in current
          ? current.originalError
          : undefined;
  }
  return false;
};

/**
 * Where a client wrapped by `guard` sits: `transport` wraps the client that sends requests, so a
 * `TypeError` from it is a network failure; `chain` wraps transformers, where it is not.
 */
export type Layer = "transport" | "chain";

const kindOf = (error: unknown, params: HttpClient.Params, layer: Layer): HttpError.Kind => {
  const cancelled = RequestParams.cancellation(error, RequestParams.signal(...params));
  if (cancelled !== undefined) {
    return cancelled;
  }
  if (isBlocked(error)) {
    return "invalidRequest";
  }
  if (error instanceof TypeError) {
    if (!RequestParams.isValid(params)) {
      return "invalidRequest";
    }
    if (layer === "transport") {
      return "network";
    }
  }
  return "unexpected";
};

/**
 * Wraps a client so that its failures reject with `HttpError` causes and its responses remember
 * the request that produced them. Errors that already carry an `HttpError` cause pass through.
 */
export const guard = (client: HttpClient.Type, layer: Layer): HttpClient.Type => {
  return async (...params) => {
    const [input, init] = params;
    const request = { url: RequestParams.url(input), method: RequestParams.method(input, init) };
    let response: Response;
    try {
      response = await client(...params);
    } catch (failure) {
      if (HttpError.is(failure)) {
        throw failure;
      }
      throw error(`Request failed: ${target(request)}`, {
        kind: kindOf(failure, params, layer),
        request,
        originalError: failure,
      });
    }
    // An inner wrapper saw the request after every transformer ran, so its record wins.
    if (Metadata.read(Metadata.requests, response) === undefined) {
      Metadata.record(Metadata.requests, response, request);
    }
    return response;
  };
};
