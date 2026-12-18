/**
 * Manual redirect handling with an origin policy, a hop limit, header stripping, and a
 * per-hop callback.
 *
 * @module transformers/Redirect
 */

import * as Failures from "../internal/Failures.ts";
import * as Metadata from "../internal/Metadata.ts";
import * as RequestParams from "../internal/RequestParams.ts";
import * as Validation from "../internal/Validation.ts";

import type * as HttpClient from "../HttpClient.ts";

export type { RedirectHop as Hop } from "../internal/Metadata.ts";

/** Redirect options. Every field is optional. */
export interface Options {
  /** The maximum number of redirects to follow. Defaults to `20`, like Fetch. */
  readonly max?: number;
  /**
   * Origins, such as `https://cdn.example.com`, that redirects may lead to besides the origin the
   * request started at, or `"*"` for any origin. Defaults to none: a redirect to another origin,
   * including an `https:` to `http:` downgrade, rejects with a `redirect` error.
   */
  readonly origins?: ReadonlyArray<string> | "*";
  /**
   * Headers removed when a redirect changes the origin.
   * Defaults to `Redirect.CREDENTIAL_HEADERS`.
   */
  readonly stripHeaders?: ReadonlyArray<string>;
  /**
   * Called before each redirect is followed. Throw to reject the request, for example when
   * the target origin is not allowed, or return `false` to return the redirect response.
   */
  readonly onRedirect?: (hop: Metadata.RedirectHop) => boolean | void | Promise<boolean | void>;
}

/** Headers carrying credentials: `Authorization`, `Cookie`, and `Proxy-Authorization`. */
export const CREDENTIAL_HEADERS: ReadonlyArray<string> = Object.freeze([
  "Authorization",
  "Cookie",
  "Proxy-Authorization",
]);

const REDIRECT_STATUSES: ReadonlySet<number> = new Set([301, 302, 303, 307, 308]);

const BODY_HEADERS: ReadonlyArray<string> = [
  "Content-Encoding",
  "Content-Language",
  "Content-Length",
  "Content-Location",
  "Content-Type",
];

/**
 * Returns the redirects followed to produce a response, or an empty list when
 * `Redirect.make` did not follow any.
 */
export const hops = (response: Response): ReadonlyArray<Metadata.RedirectHop> => {
  return Metadata.read(Metadata.redirects, response) ?? [];
};

const discard = async (response: Response): Promise<void> => {
  try {
    await response.body?.cancel();
  } catch {
    // A failure to release a redirect body must not hide the request result.
  }
};

/**
 * Creates a transformer that follows redirects itself, with `redirect: "manual"`, so that
 * transformers after it run for every hop and each hop is reported. The built-in URL transformers
 * (`prependPath`, `appendQuery`) leave redirect URLs unchanged; custom transformers after it that
 * rewrite URLs run again for every redirect URL.
 *
 * It follows the Fetch rules: 303 responses, and 301 and 302 responses to POST, switch to GET
 * without a body; other redirects repeat the method and body. A redirect is returned unfollowed
 * when it has no valid `Location`, or when the body is a stream that cannot be sent again.
 *
 * Only redirects within the origin the request started at are followed, unless `origins` allows
 * more. When an allowed redirect changes the origin, credential headers are removed, and
 * `RequestTransformer.bearerAuth` and `basicAuth` after this transformer do not add them back
 * unless their own `origins` list the target. Exceeding `max`, a disallowed origin, or a
 * `Location` that is not HTTP(S) rejects with a `redirect` error.
 *
 * Browsers hide redirect responses from scripts (`opaqueredirect`), so use this transformer in
 * server runtimes such as Node.js, Deno, or Bun.
 *
 * @param [options] - The allowed origins, hop limit, stripped headers, and redirect callback.
 * @returns A transformer that resolves to the final response; use `Redirect.hops` to inspect hops.
 *
 * @example
 * ```ts
 * import { HttpClient, Redirect } from "@zemd/http-client";
 *
 * const client = HttpClient.make([
 *   Redirect.make({ max: 5, origins: ["https://cdn.example.com"] }),
 * ]);
 * ```
 */
export const make = (options: Options = {}): HttpClient.Transformer => {
  const max = options.max ?? 20;
  const stripHeaders = options.stripHeaders ?? CREDENTIAL_HEADERS;
  const origins = options.origins === "*" ? "*" : Validation.origins(options.origins ?? []);

  return async (fetchFn, ...params) => {
    const [input, init] = params;
    let url = RequestParams.url(input);
    let method = RequestParams.method(input, init);
    let headers = RequestParams.headers(input, init);
    let body = RequestParams.body(input, init);
    const signal = RequestParams.signal(input, init);
    const followed: Metadata.RedirectHop[] = [];
    let origin: string | undefined;

    let response = await fetchFn(input, { ...init, redirect: "manual" });
    while (true) {
      const location = response.headers.get("Location");
      // Prefer the URL that was actually requested, after any downstream rewriting.
      if (response.url !== "") {
        url = response.url;
      }
      const current = RequestParams.resolveUrl(url);
      if (!REDIRECT_STATUSES.has(response.status) || location === null || current === undefined) {
        break;
      }
      if (!URL.canParse(location, current)) {
        break;
      }
      origin ??= current.origin;
      const target = new URL(location, current);
      const fail = async (reason: string): Promise<never> => {
        await discard(response);
        throw Failures.error(`${reason}: ${Failures.target({ url, method })}`, {
          kind: "redirect",
          request: { url, method },
          response,
        });
      };
      if (target.protocol !== "http:" && target.protocol !== "https:") {
        return fail(`Redirect to unsupported protocol ${target.protocol}`);
      }
      if (followed.length >= max) {
        return fail(`Too many redirects (max ${max})`);
      }
      if (target.origin !== origin && origins !== "*" && !origins.has(target.origin)) {
        return fail(`Redirect to disallowed origin ${target.origin}`);
      }

      const nextHeaders = new Headers(headers);
      let nextMethod = method;
      let nextBody = body;
      const upper = method.toUpperCase();
      if (
        (response.status === 303 && upper !== "GET" && upper !== "HEAD") ||
        ((response.status === 301 || response.status === 302) && upper === "POST")
      ) {
        nextMethod = "GET";
        nextBody = undefined;
        for (const name of BODY_HEADERS) {
          nextHeaders.delete(name);
        }
      }
      if (!RequestParams.isReplayable(nextBody)) {
        break;
      }
      if (target.origin !== current.origin) {
        for (const name of stripHeaders) {
          nextHeaders.delete(name);
        }
      }

      const hop: Metadata.RedirectHop = {
        from: url,
        to: target.href,
        status: response.status,
        method: nextMethod,
      };
      try {
        if ((await options.onRedirect?.(hop)) === false) {
          break;
        }
      } catch (error) {
        await discard(response);
        throw error;
      }

      await discard(response);
      followed.push(hop);
      url = target.href;
      method = nextMethod;
      headers = nextHeaders;
      body = nextBody;
      const { body: _body, ...rest } = init ?? {};
      response = await fetchFn(url, {
        ...rest,
        method,
        headers: Object.fromEntries(headers),
        ...(body === undefined ? {} : { body: body as NonNullable<RequestInit["body"]> }),
        ...(signal === undefined ? {} : { signal }),
        redirect: "manual",
        [RequestParams.REDIRECT_HOP]: origin,
      } as RequestInit);
    }

    if (followed.length > 0) {
      Metadata.record(Metadata.redirects, response, followed);
    }
    return response;
  };
};
