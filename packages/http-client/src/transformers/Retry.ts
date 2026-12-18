/**
 * Request retries with configurable eligibility, delay, and backoff.
 *
 * @module transformers/Retry
 */

import * as HttpError from "../HttpError.ts";
import * as Failures from "../internal/Failures.ts";
import * as Metadata from "../internal/Metadata.ts";
import * as RequestParams from "../internal/RequestParams.ts";

import type * as HttpClient from "../HttpClient.ts";

/**
 * Decides whether to retry a failed request while retries remain.
 *
 * @param error - The thrown error or non-successful HTTP response.
 * @param attempt - The one-based number of the attempt that just failed.
 * @returns Whether another request attempt should be made.
 */
export type ShouldRetry = (error: unknown, attempt: number) => boolean;

/** A delay multiplier as a function of the zero-based retry index. */
export type Backoff = (retryIndex: number) => number;

/** Details passed to `onRetry` before waiting for the next attempt. */
export interface RetryEvent {
  /** The one-based number of the attempt that just failed. */
  readonly attempt: number;
  /** The wait before the next attempt, in milliseconds. */
  readonly delay: number;
  /** The thrown error or non-successful HTTP response. */
  readonly error: unknown;
}

/** Retry options. Every field is optional. */
export interface Options {
  /** Retries after the initial attempt. Defaults to `3`. */
  readonly maxRetries?: number;
  /** The base delay in milliseconds. Defaults to `1000`. */
  readonly delay?: number;
  /**
   * `"exponential"` (default) waits `delay * 2 ** retryIndex`; `"constant"` always waits `delay`;
   * a function returns the multiplier for a zero-based retry index.
   */
  readonly backoff?: "exponential" | "constant" | Backoff;
  /** The maximum backoff delay in milliseconds. Defaults to `30000`. */
  readonly maxDelay?: number;
  /**
   * The fraction of each backoff delay, from `0` to `1`, that is randomized so that many clients
   * do not retry at the same moment: the wait is between `delay * (1 - jitter)` and `delay`.
   * `1` is "full jitter". `Retry-After` waits are not randomized. Defaults to `0`.
   */
  readonly jitter?: number;
  /**
   * Methods that may be retried, compared case-insensitively, or `"*"` for every method.
   * Defaults to `Retry.IDEMPOTENT_METHODS`, so POST and PATCH are not retried.
   */
  readonly methods?: ReadonlyArray<string> | "*";
  /** Defaults to `Retry.defaultShouldRetry`. */
  readonly shouldRetry?: ShouldRetry;
  /**
   * Waits for the `Retry-After` header of 429 and 503 responses instead of the backoff delay.
   * Defaults to `true`.
   */
  readonly respectRetryAfter?: boolean;
  /**
   * The longest `Retry-After` wait in milliseconds. A response asking for longer is returned
   * without retrying. Defaults to `60000`.
   */
  readonly maxRetryAfter?: number;
  /** Observes each retry, for example for logging. */
  readonly onRetry?: (event: RetryEvent) => void;
}

/** Methods that are safe to repeat: GET, HEAD, OPTIONS, QUERY, PUT, and DELETE. */
export const IDEMPOTENT_METHODS: ReadonlyArray<string> = Object.freeze([
  "GET",
  "HEAD",
  "OPTIONS",
  "QUERY",
  "PUT",
  "DELETE",
]);

/**
 * The default retry predicate. It retries Fetch network failures (`TypeError` and
 * `NetworkError`), timeouts (`TimeoutError`), `HttpError`s of kind `network` or `timeout`
 * (as produced by `Transport.make`), and HTTP 408, 429, and 5xx responses.
 * Aborts, other 4xx responses, and other exceptions are not retried. `Retry.make` never retries
 * once the request's own signal has aborted, so only per-attempt timeouts from transformers
 * after it, such as `Timeout.make`, are retried. Combine it to add exceptions:
 *
 * @example
 * ```ts
 * Retry.make({
 *   shouldRetry: (error, attempt) =>
 *     (error instanceof Response && error.status === 409) ||
 *     Retry.defaultShouldRetry(error, attempt),
 * });
 * ```
 */
export const defaultShouldRetry: ShouldRetry = (error) => {
  if (HttpError.is(error)) {
    return error.cause.kind === "network" || error.cause.kind === "timeout";
  }

  if (error instanceof Response) {
    return (
      error.status === 408 || error.status === 429 || (error.status >= 500 && error.status <= 599)
    );
  }

  if (error instanceof Error && error.name === "TimeoutError") {
    return true;
  }

  if (error instanceof Error && error.name === "AbortError") {
    return false;
  }

  return (
    (error instanceof TypeError && !Failures.isBlocked(error)) ||
    (typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "NetworkError")
  );
};

/**
 * Returns the number of attempts made for a response or error produced by `Retry.make`,
 * or `undefined` if no retry transformer handled it.
 */
export const attempts = (value: unknown): number | undefined => {
  return Metadata.read(Metadata.attempts, value);
};

const wait = (delay: number, signal: AbortSignal | undefined): Promise<void> => {
  signal?.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, delay);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
};

const cancelResponseBody = async (response: Response): Promise<void> => {
  try {
    await response.body?.cancel();
  } catch {
    // Failure to release a discarded response body must not replace the request result.
  }
};

/** Parses delta-seconds or an HTTP date into milliseconds. */
const parseRetryAfter = (response: Response): number | undefined => {
  if (response.status !== 429 && response.status !== 503) {
    return undefined;
  }
  const value = response.headers.get("Retry-After")?.trim();
  if (!value) {
    return undefined;
  }
  if (/^\d+$/.test(value)) {
    return Number(value) * 1000;
  }
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
};

interface Policy {
  readonly maxRetries: number;
  readonly delay: number;
  readonly backoff: Backoff;
  readonly maxDelay: number;
  readonly jitter: number;
  readonly methods: ReadonlySet<string> | undefined;
  readonly shouldRetry: ShouldRetry;
  readonly respectRetryAfter: boolean;
  readonly maxRetryAfter: number;
  readonly onRetry: ((event: RetryEvent) => void) | undefined;
}

const BACKOFFS: Readonly<Record<"exponential" | "constant", Backoff>> = {
  exponential: (index) => {
    return 2 ** index;
  },
  constant: () => {
    return 1;
  },
};

const toPolicy = (options: Options): Policy => {
  const { backoff = "exponential", methods = IDEMPOTENT_METHODS, jitter = 0 } = options;
  if (!(jitter >= 0 && jitter <= 1)) {
    throw new RangeError("Retry jitter must be between 0 and 1.", { cause: { received: jitter } });
  }
  return {
    maxRetries: options.maxRetries ?? 3,
    delay: options.delay ?? 1000,
    backoff: typeof backoff === "function" ? backoff : BACKOFFS[backoff],
    maxDelay: options.maxDelay ?? 30_000,
    jitter,
    methods:
      methods === "*"
        ? undefined
        : new Set(
            methods.map((method) => {
              return method.toUpperCase();
            }),
          ),
    shouldRetry: options.shouldRetry ?? defaultShouldRetry,
    respectRetryAfter: options.respectRetryAfter ?? true,
    maxRetryAfter: options.maxRetryAfter ?? 60_000,
    onRetry: options.onRetry,
  };
};

/** Fetch rejects these parameters before sending anything, so retrying cannot help. */
const isInvalid = (error: unknown, params: HttpClient.Params): boolean => {
  return (
    HttpError.is(error, "invalidRequest") ||
    (error instanceof TypeError && !RequestParams.isValid(params))
  );
};

/** Records the attempts made, rebuilding the cause of an `HttpError` to include them. */
const withAttempts = (error: unknown, attempts: number): unknown => {
  Metadata.record(Metadata.attempts, error, attempts);
  if (HttpError.is(error)) {
    Object.defineProperty(error, "cause", {
      value: HttpError.make({ ...error.cause, attempts }),
      configurable: true,
      writable: true,
    });
  }
  return error;
};

/**
 * Creates a transformer that retries eligible request failures.
 *
 * By default it makes up to 3 retries with exponential backoff (1s, 2s, 4s, capped at 30s),
 * retries only idempotent methods, follows `Retry-After` on 429 and 503 responses (up to 60s),
 * and uses `Retry.defaultShouldRetry`. Requests that Fetch rejects as invalid, and requests whose
 * body is a stream that cannot be sent again, are never retried. Waiting stops as soon as the
 * request's abort signal fires. Discarded response bodies are cancelled before retrying.
 *
 * When it gives up on an `HttpError`, the error's `cause` is rebuilt with `attempts` set.
 *
 * @param [options] - The retry policy.
 * @returns A transformer that returns the final response or rejects with the final thrown error.
 * @throws {RangeError} If `jitter` is not between 0 and 1.
 *
 * @example
 * ```ts
 * import { HttpClient, Retry } from "@zemd/http-client";
 *
 * const client = HttpClient.make([Retry.make({ maxRetries: 3, delay: 100, jitter: 0.5 })]);
 * ```
 */
export const make = (options: Options = {}): HttpClient.Transformer => {
  const policy = toPolicy(options);

  return async (fetchFn, ...params) => {
    const [input, init] = params;
    const signal = RequestParams.signal(input, init);
    const retryable =
      RequestParams.isReplayable(RequestParams.body(input, init)) &&
      (policy.methods === undefined ||
        policy.methods.has(RequestParams.method(input, init).toUpperCase()));
    const backoffDelay = (retries: number): number => {
      const delay = Math.min(policy.delay * policy.backoff(retries), policy.maxDelay);
      return delay - delay * policy.jitter * Math.random();
    };
    let retries = 0;

    while (true) {
      let response: Response;
      try {
        response = await fetchFn(...params);
      } catch (error) {
        if (
          !retryable ||
          retries >= policy.maxRetries ||
          signal?.aborted === true ||
          isInvalid(error, params) ||
          !policy.shouldRetry(error, retries + 1)
        ) {
          throw withAttempts(error, retries + 1);
        }

        const delayMs = backoffDelay(retries);
        policy.onRetry?.({ attempt: retries + 1, delay: delayMs, error });
        await wait(delayMs, signal);
        retries += 1;
        continue;
      }

      Metadata.record(Metadata.attempts, response, retries + 1);
      if (
        response.ok ||
        !retryable ||
        retries >= policy.maxRetries ||
        !policy.shouldRetry(response, retries + 1)
      ) {
        return response;
      }

      const retryAfter = policy.respectRetryAfter ? parseRetryAfter(response) : undefined;
      if (retryAfter !== undefined && retryAfter > policy.maxRetryAfter) {
        return response;
      }

      await cancelResponseBody(response);
      const delayMs = retryAfter ?? backoffDelay(retries);
      policy.onRetry?.({ attempt: retries + 1, delay: delayMs, error: response });
      await wait(delayMs, signal);
      retries += 1;
    }
  };
};
