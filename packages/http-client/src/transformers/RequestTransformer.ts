/**
 * Immutable transformations of request methods, headers, bodies, and options.
 *
 * @module transformers/RequestTransformer
 */

import * as RequestParams from "../internal/RequestParams.ts";
import * as Validation from "../internal/Validation.ts";

import type * as HttpClient from "../HttpClient.ts";

/** A request body. Equivalent to the DOM `BodyInit` type without requiring DOM typings. */
export type Body = NonNullable<RequestInit["body"]>;

/**
 * Creates a transformer that sets the HTTP method without mutating request options.
 * The method is uppercased, because Fetch only normalizes the case of some methods
 * (for example, it sends `patch` as written).
 *
 * @param name - A valid RFC 9110 method token, such as `GET`, `POST`, or `QUERY`.
 * @returns A transformer that forwards the uppercased method.
 * @throws {TypeError} If the method name is not a valid RFC 9110 token.
 */
export const setMethod = (name: string): HttpClient.Transformer => {
  if (!Validation.isMethod(name)) {
    throw new TypeError("Invalid HTTP method name.", { cause: { received: name } });
  }
  return mergeInit({ method: name.toUpperCase() });
};

const updateHeaders = (update: (headers: Headers) => void): HttpClient.Transformer => {
  return async (fetchFn, ...params) => {
    const [input, init] = params;
    const headers = RequestParams.headers(input, init);
    update(headers);
    return fetchFn(input, { ...init, headers: Object.fromEntries(headers.entries()) });
  };
};

/**
 * Creates a transformer that appends a header value, retaining existing values.
 * Headers of an input `Request` are kept. The caller's options and headers are not mutated.
 *
 * @param key - The header name to append.
 * @param value - The header value to append.
 * @returns A transformer that forwards a new request options object with the appended header.
 * @throws {TypeError} If the header name or value is invalid.
 */
export const appendHeader = (key: string, value: string): HttpClient.Transformer => {
  Validation.assertHeader(key, value);
  return updateHeaders((headers) => {
    return headers.append(key, value);
  });
};

/**
 * Creates a transformer that sets a header, replacing any existing values.
 *
 * @param key - The header name to set.
 * @param value - The header value.
 * @returns A transformer that forwards a new request options object with the header set.
 * @throws {TypeError} If the header name or value is invalid.
 */
export const setHeader = (key: string, value: string): HttpClient.Transformer => {
  Validation.assertHeader(key, value);
  return updateHeaders((headers) => {
    return headers.set(key, value);
  });
};

/**
 * Creates a transformer that removes a header.
 *
 * @param key - The header name to remove.
 * @returns A transformer that forwards a new request options object without the header.
 * @throws {TypeError} If the header name is invalid.
 */
export const removeHeader = (key: string): HttpClient.Transformer => {
  Validation.assertHeader(key);
  return updateHeaders((headers) => {
    return headers.delete(key);
  });
};

/**
 * Creates a transformer that sets the `User-Agent` header. Browsers may ignore it.
 *
 * @param value - The user agent string.
 * @returns A transformer that replaces the `User-Agent` header.
 * @throws {TypeError} If the value is not a valid header value.
 */
export const setUserAgent = (value: string): HttpClient.Transformer => {
  return setHeader("User-Agent", value);
};

/**
 * Creates a transformer that sets the Content-Type header to `application/json`, replacing any
 * existing value.
 *
 * @returns A transformer that sets the JSON content type without serializing the body.
 */
export const jsonContentType = (): HttpClient.Transformer => {
  return setHeader("Content-Type", "application/json");
};

/**
 * Creates a transformer that replaces the request body without mutating request options.
 *
 * @param value - The body to send, already serialized when necessary.
 * @returns A transformer that forwards the supplied body with the other request options.
 */
export const setBody = (value: Body): HttpClient.Transformer => {
  return mergeInit({ body: value });
};

/**
 * Creates a transformer that shallowly merges request options, such as `redirect`, `cache`,
 * `credentials`, or a runtime-specific `dispatcher`. Supplied fields replace existing ones,
 * including `headers`; use the header transformers to edit individual headers.
 *
 * @param partial - The request options to merge.
 * @returns A transformer that forwards the merged request options.
 */
export const mergeInit = (partial: RequestInit): HttpClient.Transformer => {
  return async (fetchFn, ...params) => {
    const [input, init] = params;
    return fetchFn(input, { ...init, ...partial });
  };
};

/**
 * Creates a transformer that replaces the abort signal. To add a timeout while keeping
 * the caller's signal, use `Timeout.make`.
 *
 * @param signal - The signal that aborts the request.
 * @returns A transformer that forwards the request with the signal.
 */
export const setSignal = (signal: AbortSignal): HttpClient.Transformer => {
  return mergeInit({ signal });
};

/** Options shared by the authentication transformers. */
export interface AuthOptions {
  /**
   * Origins, such as `https://api.example.com`, that receive the credentials.
   * Requests to other origins, and relative URLs that cannot be resolved, are sent without them.
   * When omitted, every request receives the credentials, except redirects followed by
   * `Redirect.make` to an origin other than the one the request started at.
   */
  readonly origins?: ReadonlyArray<string>;
}

const authorization = (value: string, options: AuthOptions): HttpClient.Transformer => {
  Validation.assertHeader("Authorization", value);
  const origins = options.origins === undefined ? undefined : Validation.origins(options.origins);
  const setAuthorization = updateHeaders((headers) => {
    return headers.set("Authorization", value);
  });

  return async (fetchFn, ...params) => {
    const origin = RequestParams.resolveUrl(RequestParams.url(params[0]))?.origin;
    const allowed =
      origins === undefined
        ? (RequestParams.redirectOrigin(params[1]) ?? origin) === origin
        : origin !== undefined && origins.has(origin);
    if (!allowed) {
      return fetchFn(...params);
    }
    return setAuthorization(fetchFn, ...params);
  };
};

const toBase64 = (value: string): string => {
  let binary = "";
  for (const byte of new TextEncoder().encode(value)) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
};

/**
 * Creates a transformer that sets HTTP Basic credentials (RFC 7617), encoded as UTF-8.
 *
 * @param username - The user ID. It must not contain a colon.
 * @param password - The password.
 * @param [options] - Origins allowed to receive the credentials.
 * @returns A transformer that sets the `Authorization` header.
 * @throws {TypeError} If the username contains a colon, or an origin is invalid.
 */
export const basicAuth = (
  username: string,
  password: string,
  options: AuthOptions = {},
): HttpClient.Transformer => {
  if (username.includes(":")) {
    throw new TypeError("A Basic authentication username must not contain a colon.");
  }
  return authorization(`Basic ${toBase64(`${username}:${password}`)}`, options);
};

/**
 * Creates a transformer that sets a Bearer token (RFC 6750).
 *
 * @param token - The access token.
 * @param [options] - Origins allowed to receive the token.
 * @returns A transformer that sets the `Authorization` header.
 * @throws {TypeError} If the token is empty or not a valid header value, or an origin is invalid.
 */
export const bearerAuth = (token: string, options: AuthOptions = {}): HttpClient.Transformer => {
  if (token.length === 0) {
    throw new TypeError("A Bearer token must not be empty.");
  }
  return authorization(`Bearer ${token}`, options);
};
