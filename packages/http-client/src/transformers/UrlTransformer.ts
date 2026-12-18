/**
 * URL path and query transformations with raw path segment encoding.
 *
 * @module transformers/UrlTransformer
 */

import * as RequestParams from "../internal/RequestParams.ts";

import type * as HttpClient from "../HttpClient.ts";

const INVALID_PATH_DELIMITER = /[%/\\?#]/;

const hasControlCharacter = (value: string): boolean => {
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (
      codePoint !== undefined &&
      (codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f))
    ) {
      return true;
    }
  }
  return false;
};

/**
 * Encodes one raw URL path segment without allowing it to alter route structure.
 * Pre-encoded input is rejected so callers cannot trigger ambiguous double decoding.
 *
 * @param value - The raw, non-empty segment to encode exactly once.
 * @returns The percent-encoded path segment.
 * @throws {TypeError} If the value is empty, a dot segment, or contains a path delimiter,
 *   percent sign, query delimiter, fragment delimiter, backslash, or control character.
 * @throws {URIError} If the value contains an unpaired UTF-16 surrogate.
 */
export const encodePathSegment = (value: string): string => {
  if (
    value.length === 0 ||
    value === "." ||
    value === ".." ||
    INVALID_PATH_DELIMITER.test(value) ||
    hasControlCharacter(value)
  ) {
    throw new TypeError("Invalid URL path segment.", { cause: { received: value } });
  }
  return encodeURIComponent(value);
};

/** A scalar query value. Numbers and booleans are converted with `String`. */
export type QueryValue = string | number | boolean;

/**
 * Query parameters: `URLSearchParams`, or a record whose array values become repeated
 * parameters and whose `undefined` values are skipped.
 */
export type QueryParameters =
  | URLSearchParams
  | Readonly<Record<string, QueryValue | ReadonlyArray<QueryValue> | undefined>>;

const toSearchParams = (query: QueryParameters): URLSearchParams => {
  if (query instanceof URLSearchParams) {
    return new URLSearchParams(query);
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const values: ReadonlyArray<QueryValue> =
      value === undefined ? [] : Array.isArray(value) ? value : [value as QueryValue];
    for (const item of values) {
      search.append(key, String(item));
    }
  }
  return search;
};

/** Joins two path parts with exactly one slash. */
const joinPath = (head: string, tail: string): string => {
  if (tail === "") {
    return head;
  }
  if (head === "") {
    return tail;
  }
  return `${head.replace(/\/+$/, "")}/${tail.replace(/^\/+/, "")}`;
};

/** Joins two serialized queries without re-encoding either of them. */
const joinQuery = (head: string, tail: string): string => {
  return [head.replace(/^\?/, ""), tail].filter(Boolean).join("&");
};

interface Parts {
  readonly path: string;
  /** The serialized query, without `?`. */
  readonly query: string;
  readonly hash: string;
}

const splitRelative = (value: string): Parts => {
  const hashAt = value.indexOf("#");
  const rest = hashAt === -1 ? value : value.slice(0, hashAt);
  const queryAt = rest.indexOf("?");
  return {
    path: queryAt === -1 ? rest : rest.slice(0, queryAt),
    query: queryAt === -1 ? "" : rest.slice(queryAt + 1),
    hash: hashAt === -1 ? "" : value.slice(hashAt),
  };
};

const joinRelative = ({ path, query, hash }: Parts): string => {
  return `${path}${query === "" ? "" : `?${query}`}${hash}`;
};

/** Rewrites the path and query of a URL, keeping the input type and the Request options. */
const rewrite = (
  input: HttpClient.Params[0],
  update: (parts: Parts) => Parts,
): HttpClient.Params[0] => {
  if (typeof input === "string" && !URL.canParse(input)) {
    return joinRelative(update(splitRelative(input)));
  }
  const url = new URL(input instanceof Request ? input.url : input);
  const next = update({ path: url.pathname, query: url.search.slice(1), hash: url.hash });
  url.pathname = next.path;
  url.search = next.query;
  if (input instanceof Request) {
    return new Request(url, input);
  }
  return input instanceof URL ? url : url.href;
};

/** Skips redirect hops followed by `Redirect.make`, whose URLs are final. */
const urlTransformer = (
  transform: (input: HttpClient.Params[0]) => HttpClient.Params[0],
): HttpClient.Transformer => {
  return async (fetchFn, ...params) => {
    const [input, init] = params;
    if (RequestParams.isRedirectHop(init)) {
      return fetchFn(...params);
    }
    return fetchFn(transform(input), init);
  };
};

/**
 * Creates a transformer that resolves relative URL strings against a base URL, such as an API
 * root. The relative path is appended to the base path with exactly one slash, and its query is
 * appended to the base query. Absolute URLs, `URL` objects, and `Request` inputs are left
 * unchanged.
 *
 * @param value - An absolute base URL, such as `https://api.example.com/v1`.
 * @returns A transformer that forwards absolute URL strings.
 * @throws {TypeError} If the value is not an absolute URL or has a fragment.
 *
 * @example
 * ```ts
 * const api = HttpClient.make([UrlTransformer.baseUrl("https://api.example.com/v1")]);
 * await api("/users/1"); // https://api.example.com/v1/users/1
 * ```
 */
export const baseUrl = (value: string): HttpClient.Transformer => {
  if (!URL.canParse(value) || new URL(value).hash !== "") {
    throw new TypeError("Invalid base URL.", { cause: { received: value } });
  }
  const base = new URL(value);
  return urlTransformer((input) => {
    if (typeof input !== "string" || URL.canParse(input)) {
      return input;
    }
    const relative = splitRelative(input);
    const url = new URL(base);
    url.pathname = joinPath(base.pathname, relative.path);
    url.search = joinQuery(base.search, relative.query);
    url.hash = relative.hash;
    return url.href;
  });
};

/**
 * Creates a transformer that prepends a path to the request URL's path, joining them with exactly
 * one slash. Absolute URLs keep their origin; relative URL strings get the path prepended.
 * Redirect URLs followed by `Redirect.make` are left unchanged. To resolve relative URLs
 * against an API root, use `baseUrl`.
 *
 * @param value - The path to prepend, such as `/v1`.
 * @returns A transformer that forwards the updated URL and original request options.
 * @throws {TypeError} If the value is an absolute URL or contains a query or fragment.
 */
export const prependPath = (value: string): HttpClient.Transformer => {
  if (URL.canParse(value) || /[?#]/.test(value)) {
    throw new TypeError("Invalid URL path prefix.", { cause: { received: value } });
  }
  return urlTransformer((input) => {
    return rewrite(input, (parts) => {
      return { ...parts, path: joinPath(value, parts.path) };
    });
  });
};

/**
 * Creates a transformer that appends query parameters to the request URL. The existing query is
 * kept exactly as written, including values with the same key; the new parameters are encoded
 * with `URLSearchParams`. Redirect URLs followed by `Redirect.make` are left unchanged.
 *
 * @param parameters - `URLSearchParams` or a record of values; arrays add one parameter per item
 *   and `undefined` values are skipped.
 * @returns A transformer that forwards the updated URL and original request options.
 */
export const appendQuery = (parameters: QueryParameters): HttpClient.Transformer => {
  const added = toSearchParams(parameters).toString();
  return urlTransformer((input) => {
    return rewrite(input, (parts) => {
      return { ...parts, query: joinQuery(parts.query, added) };
    });
  });
};
