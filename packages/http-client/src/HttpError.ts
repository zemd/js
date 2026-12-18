/**
 * Failure details for HTTP requests. Errors are plain native `Error`s; every diagnostic lives in a
 * branded plain object passed as their `cause`, created with `HttpError.make`.
 *
 * @module HttpError
 */

import * as Metadata from "./internal/Metadata.ts";

import type * as StandardSchema from "./internal/StandardSchema.ts";

export type { RedirectHop, RequestMetadata } from "./internal/Metadata.ts";

/**
 * The stage that failed:
 * - `network`: the underlying client failed to get a response.
 * - `timeout`: a timeout fired (`TimeoutError`), for example from `Timeout.make`.
 * - `aborted`: the request was aborted (`AbortError`).
 * - `invalidRequest`: the request was rejected before sending: an invalid URL, method, or header.
 * - `redirect`: `Redirect.make` could not or would not follow a redirect.
 * - `status`: no `ResponseHandler.match` case handles the response status.
 * - `parse`: reading or decoding the response body failed.
 * - `validation`: a schema rejected the decoded body; see `cause.issues`.
 * - `unexpected`: any other exception, such as a bug in a transformer.
 */
export const Kinds = [
  "network",
  "timeout",
  "aborted",
  "invalidRequest",
  "redirect",
  "status",
  "parse",
  "validation",
  "unexpected",
] as const;

/** The stage that failed; one of `Kinds`. */
export type Kind = (typeof Kinds)[number];

/**
 * Brands failure objects created by `make`. Registered with `Symbol.for`, so failures from another
 * copy of the package are recognized too.
 */
export const Brand: unique symbol = Symbol.for("@zemd/http-client/HttpError");

/** Context retained about a failed request, response, or body. */
export interface Options<K extends Kind = Kind> {
  readonly kind: K;
  /** Defaults to the request `Transport.make` recorded for `response`. */
  readonly request?: Metadata.RequestMetadata | undefined;
  readonly response?: Response | undefined;
  /** Original transport, transformer, decoder, or schema failure. */
  readonly originalError?: unknown;
  /** The decoded body: an error body for `status`, or the value a schema rejected. */
  readonly body?: unknown;
  /** The body text read before the failure, when available. */
  readonly rawBody?: string | undefined;
  /** A failure reading or decoding an error body, without masking its status. */
  readonly bodyError?: unknown;
  /** Whether the captured body was cut off at the `maxBytes` limit. */
  readonly bodyTruncated?: boolean | undefined;
  /** Issues reported by a schema for `validation` failures. */
  readonly issues?: ReadonlyArray<StandardSchema.Issue> | undefined;
  /** Attempts made by `Retry.make`. Defaults to the attempts it recorded for `response`. */
  readonly attempts?: number | undefined;
}

/**
 * The plain diagnostic object stored in a native Error's `cause`. `response` and `originalError`
 * are the original objects; the other fields are snapshots.
 */
export interface Failure<K extends Kind = Kind> extends Omit<
  Options<K>,
  "request" | "attempts" | "bodyTruncated" | "issues"
> {
  readonly [Brand]: true;
  /** The last request forwarded through the client, when known. */
  readonly request: Metadata.RequestMetadata | undefined;
  /** The final response URL, or the request URL. */
  readonly url: string | undefined;
  readonly method: string | undefined;
  readonly status: number | undefined;
  readonly statusText: string | undefined;
  readonly headers: Readonly<Record<string, string>> | undefined;
  readonly contentType: string | null | undefined;
  /** Attempts made by `Retry.make`, when it handled the request. */
  readonly attempts: number | undefined;
  /** Redirects followed by `Redirect.make`, when it handled the request. */
  readonly redirects: ReadonlyArray<Metadata.RedirectHop> | undefined;
  /** Whether the captured body was cut off at the `maxBytes` limit. */
  readonly bodyTruncated: boolean | undefined;
  /** Issues reported by a schema for `validation` failures. */
  readonly issues: ReadonlyArray<StandardSchema.Issue> | undefined;
}

/** A native Error whose `cause` is a failure created by `make`. */
export type Type<K extends Kind = Kind> = Error & { readonly cause: Failure<K> };

const isFailure = (value: unknown): value is Failure => {
  return (
    typeof value === "object" &&
    value !== null &&
    Brand in value &&
    value[Brand] === true &&
    "kind" in value &&
    (Kinds as ReadonlyArray<unknown>).includes(value.kind)
  );
};

/**
 * Narrows unknown failures to errors whose `cause` was created by `make`, optionally of one kind.
 *
 * @example
 * ```ts
 * if (HttpError.is(error, "status") && error.cause.status === 404) return null;
 * ```
 */
export const is = <K extends Kind = Kind>(value: unknown, kind?: K): value is Type<K> => {
  return (
    value instanceof Error &&
    isFailure(value.cause) &&
    (kind === undefined || Object.is(value.cause.kind, kind))
  );
};

/**
 * Creates the branded failure object to pass as a native Error's `cause`, snapshotting response
 * metadata and transformer details.
 *
 * @example
 * ```ts
 * throw new Error("Quota exceeded", { cause: HttpError.make({ kind: "status", response }) });
 * ```
 */
export const make = <K extends Kind>(options: Options<K>): Failure<K> => {
  const { kind, response, originalError } = options;
  const request = options.request ?? Metadata.read(Metadata.requests, response);
  const failure = {
    kind,
    request: request === undefined ? undefined : { ...request },
    url: response?.url || request?.url,
    method: request?.method,
    status: response?.status,
    statusText: response?.statusText,
    headers: response === undefined ? undefined : Object.fromEntries(response.headers),
    contentType: response?.headers.get("Content-Type"),
    attempts: options.attempts ?? Metadata.read(Metadata.attempts, response ?? originalError),
    redirects: Metadata.read(Metadata.redirects, response),
    body: options.body,
    rawBody: options.rawBody,
    originalError,
    bodyError: options.bodyError,
    bodyTruncated: options.bodyTruncated,
    issues: options.issues,
    response,
  };
  return Object.defineProperty(failure, Brand, { value: true }) as Failure<K>;
};
