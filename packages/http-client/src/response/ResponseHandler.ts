/**
 * Response handlers defined ahead of a request: `match` maps statuses to body decoders and
 * `bind` attaches a handler to a client, producing a fetch-shaped function.
 *
 * @module response/ResponseHandler
 */

import * as HttpError from "../HttpError.ts";
import * as Failures from "../internal/Failures.ts";
import * as RequestParams from "../internal/RequestParams.ts";
import * as Transport from "../Transport.ts";
import * as Body from "./Body.ts";

import type * as HttpClient from "../HttpClient.ts";

/** A status class key, matching every status from `100`–`199` for `"1xx"` and so on. */
export type Range = "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type ToNumber<S> = S extends `${infer N extends number}` ? N : never;

/** The statuses of a class as a literal union, e.g. `400 | 401 | … | 499` for `"4xx"`. */
export type StatusIn<R extends Range> = R extends `${infer Head extends number}xx`
  ? ToNumber<`${Head}${Digit}${Digit}`>
  : never;

/**
 * Decoders by status: exact statuses (`200`), classes (`"4xx"`), and `default`.
 * Exact statuses take precedence over classes, and classes over `default`.
 */
export type Cases = { readonly [status: number]: Body.Decoder<unknown> } & {
  readonly [K in Range | "default"]?: Body.Decoder<unknown>;
};

/** Rejects keys that are not statuses, status classes, or `default`, such as typos. */
type Checked<C> = C & {
  readonly [K in Exclude<keyof C, number | `${number}` | Range | "default">]: never;
};

type Exact<K> = K extends number ? K : ToNumber<K>;

type StatusOf<C, K> = [Exact<K>] extends [never]
  ? K extends Range
    ? Exclude<StatusIn<K>, Exact<keyof C>>
    : number
  : Exact<K>;

type DataOf<D> = D extends (response: Response) => infer Value ? Awaited<Value> : never;

/** The result of a `match` handler: one `{ status, data }` variant per case. */
export type Result<C> = {
  [K in keyof C]-?: { readonly status: StatusOf<C, K>; readonly data: DataOf<C[K]> };
}[keyof C];

export interface Options {
  /** The maximum number of bytes of an unmatched response body captured in the error. */
  readonly maxBytes?: number | undefined;
}

const select = (cases: Cases, status: number): Body.Decoder<unknown> | undefined => {
  return (
    cases[status] ??
    (cases as Record<string, Body.Decoder<unknown> | undefined>)[`${Math.floor(status / 100)}xx`] ??
    cases.default
  );
};

/**
 * Creates a handler that decodes a response with the decoder for its status and resolves to
 * `{ status, data }`. It rejects only when no case matches (`status`, with the error body in
 * `cause.body`), the body cannot be decoded (`parse`), or a schema rejects it (`validation`).
 * Errors thrown by custom decoders are reported as `parse` with the original in
 * `cause.originalError`.
 *
 * @param cases - Decoders by exact status, status class (`"2xx"`), or `default`.
 * @param [options] - The size limit for capturing unmatched error bodies.
 * @returns A handler resolving to a union of `{ status, data }` variants.
 *
 * @example
 * ```ts
 * const readUser = ResponseHandler.match({
 *   200: Body.json(UserSchema),
 *   404: Body.empty(),
 *   "4xx": Body.json<ApiError>(),
 * });
 * const result = await readUser(await fetch("https://example.com/users/1"));
 * if (result.status === 200) console.log(result.data.name);
 * ```
 */
export const match = <const C extends Cases>(
  cases: Checked<C>,
  options: Options = {},
): Body.Decoder<Result<C>> => {
  return async (response) => {
    const decoder = select(cases, response.status);
    if (decoder === undefined) {
      const captured = await Body.capture(response, options);
      throw Failures.error(`Unexpected response status: ${Failures.describe(response)}`, {
        kind: "status",
        response,
        ...captured,
      });
    }
    let data: unknown;
    try {
      data = await decoder(response);
    } catch (originalError) {
      if (HttpError.is(originalError)) {
        throw originalError;
      }
      throw Failures.error(`Failed to decode response: ${Failures.describe(response)}`, {
        kind: RequestParams.cancellation(originalError) ?? "parse",
        response,
        originalError,
      });
    }
    return { status: response.status, data } as Result<C>;
  };
};

/**
 * Attaches a handler to a client, producing a function with fetch's parameters that resolves to
 * the handler's result. Transport failures are classified with `Transport.make`.
 *
 * @param client - The client that sends requests, e.g. one built with `HttpClient.make`.
 * @param handler - The handler applied to every response, e.g. one built with `match`.
 * @returns A function accepting `(input, init?)` like fetch.
 *
 * @example
 * ```ts
 * const api = HttpClient.make([UrlTransformer.baseUrl("https://example.com")]);
 * const getUser = ResponseHandler.bind(api, ResponseHandler.match({ 200: Body.json<User>() }));
 * const { data } = await getUser("/users/1");
 * ```
 */
export const bind = <Value>(
  client: HttpClient.Type,
  handler: Body.Decoder<Value>,
): ((...params: HttpClient.Params) => Promise<Value>) => {
  const transport = Transport.make(client);
  return async (...params) => {
    return handler(await transport(...params));
  };
};
