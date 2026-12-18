# Building block for Fetch API

This is a small, zero dependencies building block for creating HTTP clients based on native fetch api. It allows you to create native fetch-based API clients function easily and transparently.

## Installation

```sh
npm install @zemd/http-client
pnpm add @zemd/http-client
```

## Usage

```ts
import { HttpClient, RequestTransformer } from "@zemd/http-client";

const myfetch = HttpClient.make(
  [RequestTransformer.setMethod("POST"), RequestTransformer.jsonContentType()],
  fetch,
);
// ^ myfetch is a `fetch` function with configured http method and Content-Type
const resp = await myfetch("https://example.com");
// ^ calling `myfetch` is the same as calling `fetch` with the same arguments
```

As you can see the configuration and usage are very simple and straightforward.

Some real-world examples you can find in `../apis/` folder.

A simple example you can also find here [src/example.ts](./src/example.ts)

### Modules

Functionality is grouped into Effect-style namespaces. They use native fetch and promises
and require no Effect runtime. `HttpClient.make` applies transformers in the listed order and accepts
readonly arrays. Request option transforms copy the caller's `RequestInit` rather than mutating it.

| Module               | Operations                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HttpClient`         | `make(transformers, client)`; `Type`, `Params`, and `Transformer` types                                                                                     |
| `ResponseHandler`    | `match(cases, options)`, `bind(client, handler)`; `Cases`, `Result`, `Range`, and `StatusIn` types                                                          |
| `Body`               | `json(schema?, options)`, `text`, `bytes`, `empty`, `raw`; `readBody`, `readText`, `capture`; `Decoder`, `Schema`, `Limited`, and `Captured` types          |
| `HttpError`          | `is(error, kind)`, `make`, `Kinds`, `Brand`; `Type`, `Failure`, and `Options` types                                                                         |
| `Transport`          | `make(client)`                                                                                                                                              |
| `FetchMock`          | **Deprecated.** `fetch`, `register`, `clear`; `Pathname`, `Method`, and `Implementation` types                                                              |
| `RequestTransformer` | `setMethod`, `appendHeader`, `setHeader`, `removeHeader`, `setUserAgent`, `jsonContentType`, `setBody`, `mergeInit`, `setSignal`, `basicAuth`, `bearerAuth` |
|                      | `Body` type                                                                                                                                                 |
| `UrlTransformer`     | `baseUrl`, `prependPath`, `appendQuery`, `encodePathSegment`; `QueryParameters` type                                                                        |
| `Retry`              | `make(options)`; `defaultShouldRetry`, `IDEMPOTENT_METHODS`, `attempts`                                                                                     |
| `Timeout`            | `make(ms)`                                                                                                                                                  |
| `Redirect`           | `make(options)`; `hops`, `CREDENTIAL_HEADERS`                                                                                                               |
| `Cache`              | `make(maxAge, maxEntries)`                                                                                                                                  |
| `Debug`              | `make(logger)`; `RequestMetadata` and `Logger` types                                                                                                        |

`appendHeader` appends header values; `setHeader` and `jsonContentType` replace them. Header
transformers keep the headers of a `Request` input and throw a `TypeError` when created with an
invalid name or a value `Headers` would reject (non-Latin-1 characters, NUL, CR, or LF).
`setMethod` uppercases the method, because Fetch sends methods such as `patch` as written.
`mergeInit` shallowly merges request options such as `redirect`, `cache`, or `dispatcher`.
`baseUrl` resolves relative URL strings against an API root such as `https://api.example.com/v1`,
joining the paths with one slash; absolute URLs, `URL` objects, and `Request` inputs are unchanged.
`prependPath` prepends a path such as `/v1` to the URL's path, joining them with one slash.
`appendQuery` accepts `URLSearchParams` or a record of strings, numbers, and booleans; array values
add one parameter per item and `undefined` values are skipped. The existing query is kept exactly
as written, and the new parameters are encoded with `URLSearchParams`.
`encodePathSegment` encodes a value for use in a pathname; it does not create a transformer.

The published type declarations need only ES and `@types/node` (or DOM) typings; request bodies
use `RequestTransformer.Body`, an alias of `NonNullable<RequestInit["body"]>`.

Custom transformers use `HttpClient.Type`, `HttpClient.Params`, and `HttpClient.Transformer`.
Retry predicates use `Retry.ShouldRetry`. All original flat function exports and type names are
deprecated. They remain available as aliases for compatibility; use the
namespace API for new code. `createEndpoint` is built on `ResponseHandler` and rejects with the
`HttpError`s described below.

`HttpClient.ts` owns composition and fetch types, `HttpError.ts` and `Transport.ts` own failures.
The `response/` modules decode responses, and the `transformers/` modules hold one namespace each. The
deprecated flat aliases live in the `legacy/` folder, and the deprecated `FetchMock` modules live in
`legacy/mock/`.

<details>
<summary>Migrating from the deprecated flat API</summary>

Replace flat imports with the corresponding namespace imports from `@zemd/http-client`.
Arguments and return types are unchanged, except for `prefix` and `retry`. `prefix` concatenates
its value without a separator: use `UrlTransformer.baseUrl` for an API root and `prependPath` for
a path prefix. `retry(maxRetries, delay, backoffFactor, shouldRetry)` becomes
`Retry.make({ maxRetries, delay, backoff, shouldRetry })`. Unlike `HttpClient.make`, `compose`
does not wrap failures in `HttpError`s. The mock aliases have no namespace replacement; see
[Mocking requests in tests](#mocking-requests-in-tests).

| Deprecated export                       | Replacement                             |
| --------------------------------------- | --------------------------------------- |
| `compose`                               | `HttpClient.make`                       |
| `createEndpoint`                        | `ResponseHandler.bind` with `match`     |
| `method`                                | `RequestTransformer.setMethod`          |
| `header`                                | `RequestTransformer.appendHeader`       |
| `json`                                  | `RequestTransformer.jsonContentType`    |
| `body`                                  | `RequestTransformer.setBody`            |
| `prefix`                                | `UrlTransformer.baseUrl`, `prependPath` |
| `query`                                 | `UrlTransformer.appendQuery`            |
| `pathSegment`                           | `UrlTransformer.encodePathSegment`      |
| `retry`                                 | `Retry.make` with an options object     |
| `cache`                                 | `Cache.make`                            |
| `debug`                                 | `Debug.make`                            |
| `fetchMock`                             | A fetch-compatible stub                 |
| `addEndpointMock`                       | A fetch-compatible stub                 |
| `clearEndpointMocks`                    | A fetch-compatible stub                 |
| `Fetch`, `TFetchFn`                     | `HttpClient.Type`                       |
| `FetchParams`, `TFetchFnParams`         | `HttpClient.Params`                     |
| `FetchTransformer`, `TFetchTransformer` | `HttpClient.Transformer`                |
| `TShouldRetry`                          | `Retry.ShouldRetry`                     |
| `DebugRequest`                          | `Debug.RequestMetadata`                 |
| `DebugLogger`                           | `Debug.Logger`                          |
| `TMockPathname`                         | A fetch-compatible stub                 |
| `TMockMethod`                           | A fetch-compatible stub                 |
| `TMockImplementation`                   | `HttpClient.Type`                       |

</details>

### Creating API clients

Build the shared setup once with `HttpClient.make` and reuse it; it has the same shape as `fetch`.
Per-request transformers wrap it: `HttpClient.make(perRequest, api)` runs them before the shared
ones. Use `HttpClient.make([...common, ...perRequest])` when they must run after.

Responses are handled by a handler defined ahead of the request. `ResponseHandler.match(cases)`
maps statuses to `Body` decoders, and `ResponseHandler.bind(client, handler)` attaches it to a
client, producing a function that takes fetch's arguments and resolves to `{ status, data }`:

```ts
import { Body, HttpClient, ResponseHandler, UrlTransformer } from "@zemd/http-client";

const api = HttpClient.make([UrlTransformer.baseUrl("https://example.com")]);

const getUser = ResponseHandler.bind(
  api,
  ResponseHandler.match({
    200: Body.json(UserSchema), // any Standard Schema: validated at runtime
    404: Body.empty(),
    "4xx": Body.json<ApiError>(), // a type argument only describes the body
  }),
);

const result = await getUser("/users/1");
switch (result.status) {
  case 200:
    return result.data; // User
  case 404:
    return null;
  default:
    throw new Error(result.data.message); // result.status is 400 | 401 | … | 499, without 404
}
```

- Cases are exact statuses (`200`), status classes (`"2xx"` … `"5xx"`), or `default`. An exact
  status takes precedence over its class, and a class over `default`. Class keys type `status` as
  a literal union of that class's statuses, minus the statuses that have their own case.
- A matched status always resolves to `{ status, data }`. The handler rejects only when no case
  matches (kind `status`, with the error body captured), the body cannot be decoded (`parse`), or a
  schema rejects it (`validation`).
- The library doesn't decide what an SDK returns: map results, unwrap `data`, or throw your own
  errors around `bind`. Handlers are `Body.Decoder`s, plain functions of a `Response`, so they can
  also be applied to any `Response` directly.

| Decoder                       | Result                                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `Body.json<T>(options?)`      | JSON, typed as `T` without a runtime check. An empty or malformed body is a `parse` error.    |
| `Body.json(schema, options?)` | JSON validated by a [Standard Schema](https://standardschema.dev) (Zod, Valibot, ArkType, …). |
| `Body.text(options?)`         | The body as UTF-8 text.                                                                       |
| `Body.bytes(options?)`        | The body as a `Uint8Array`.                                                                   |
| `Body.empty()`                | `undefined`; the body is discarded. Map HEAD, 204, and 205 responses to it.                   |
| `Body.raw()`                  | The unread `Response`.                                                                        |
| `(response) => value`         | A custom decoder, synchronous or asynchronous. Its failures are reported as `parse`.          |

Empty responses are never skipped implicitly: `Body.json()` on a 204 rejects, so give such statuses
their own `Body.empty()` case.

#### Limiting body size

`Body.json`, `text`, and `bytes` accept `{ maxBytes }`. They read at most `maxBytes` bytes and
cancel the rest of the stream; a larger body rejects with a `parse` error whose
`cause.bodyTruncated` is `true` and whose `cause.rawBody` holds the text read. The second argument
of `ResponseHandler.match(cases, { maxBytes })` limits how much of an unmatched error body is
captured. `Body.readBody(response, maxBytes?)` and `Body.readText(response, maxBytes?)` expose the
same streaming reader for custom decoders, and `Body.capture(response, { maxBytes })` reads a clone
of a body for diagnostics without throwing, as `match` does for unmatched statuses.

```ts
const page = ResponseHandler.match({ 200: Body.text({ maxBytes: 1_000_000 }) });
```

<details>
<summary>Error details and handling</summary>

Failures reject with a plain native `Error`. All diagnostics live in its `cause`, a plain object
created with `HttpError.make({ kind, ... })` and branded with the `HttpError.Brand` symbol.
`HttpError.is(error)` narrows unknown values to `HttpError.Type`, and `HttpError.is(error, "status")`
checks the kind (`error.cause.kind`) too. The symbol is registered with `Symbol.for`, so failures
from another copy of the package are recognized as well. SDKs can throw their own errors with the
same shape: `new Error("Quota exceeded", { cause: HttpError.make({ kind: "status", response }) })`.

For example, a server returning HTML where JSON was expected produces a message containing the
method, URL, status, expected format, and received content type. The response body is available
separately, without being inserted into the message.

| Property in `error.cause`                                    | Information                                                                                                      |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `kind`                                                       | The stage that failed; see below.                                                                                |
| `request`, `method`, `url`                                   | Request URL and method, when known; `url` prefers the final response URL when available.                         |
| `response`, `status`, `statusText`, `headers`, `contentType` | Original response and snapshotted metadata, when received. Headers are a plain object with lowercase keys.       |
| `body`, `rawBody`                                            | An unmatched status's body decoded as JSON or text, or the value a schema rejected, plus the original text read. |
| `issues`                                                     | The issues reported by a schema, for `validation` failures.                                                      |
| `bodyTruncated`                                              | `true` when the captured body was cut off at `maxBytes`.                                                         |
| `originalError`                                              | Original transport, decoder, or schema failure, including abort reasons, preserved by identity.                  |
| `bodyError`                                                  | An unmatched status body's read/JSON decoding failure, without hiding the status.                                |
| `attempts`, `redirects`                                      | Attempts made by `Retry.make` and redirects followed by `Redirect.make`, when they handled the request.          |

| Kind             | Meaning                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `network`        | The underlying client failed to produce a response, e.g. DNS, connection, or TLS failures.      |
| `timeout`        | A `TimeoutError` aborted the request, for example from `Timeout.make` or `AbortSignal.timeout`. |
| `aborted`        | The request was aborted (`AbortError`, or the signal's own abort reason).                       |
| `invalidRequest` | The request was rejected before sending: an invalid URL, method, or header.                     |
| `redirect`       | `Redirect.make` exceeded its hop limit, or met a disallowed origin or a non-HTTP(S) URL.        |
| `status`         | No `ResponseHandler.match` case handles the response status.                                    |
| `parse`          | Reading or decoding the response body failed, or the body exceeded `maxBytes`.                  |
| `validation`     | A schema passed to `Body.json` rejected the decoded body.                                       |
| `unexpected`     | Any other exception, such as a bug in a transformer.                                            |

Every client built by `HttpClient.make` rejects with these errors. It wraps the underlying client
(`globalThis.fetch` by default) with `Transport.make`, which classifies network failures precisely
and records the final request after every transformer ran, for use in later error messages. It
also wraps the composed client, so an error thrown by a transformer, such as a logger or an
`onRedirect` callback, is reported as `timeout` or `aborted` for cancellations, `invalidRequest`
for invalid parameters, and `unexpected` otherwise, with the original in `cause.originalError`.
`ResponseHandler.bind` applies `Transport.make` to the client it is given, and `Transport.make`
can wrap any other fetch-compatible function on its own. Addresses blocked by `AddressGuard` are
reported as `invalidRequest`.

Error messages redact URL user information and query or fragment parameters that look like
credentials (tokens, keys, signatures, passwords), as `Debug.make` does. `error.cause.url` and
`error.cause.request.url` keep the original URL.

Unmatched error bodies are read from a clone, so `error.cause.response` remains unread. Decoders
consume the original body; on a decoding failure use `error.cause.rawBody` to inspect the captured
text.

The package doesn't serialize or log errors. `error.cause` is a plain object holding the original
`response` and `originalError` objects, captured headers, and bodies, so pick the fields your
logger should record and redact what your API treats as sensitive:

```ts
try {
  await getUser("/users/1");
} catch (error) {
  if (HttpError.is(error)) {
    const { kind, method, url, status, attempts } = error.cause;
    logger.error({ kind, method, url, status, attempts }, error.message);
  }
  throw error;
}
```

</details>

### QUERY requests

Use `RequestTransformer.setMethod("QUERY")` with a serialized body and its content type.
[RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html) defines QUERY as a safe, idempotent
HTTP method whose request content describes the query to perform.

```ts
import { Body, HttpClient, RequestTransformer, ResponseHandler } from "@zemd/http-client";

const searchUsers = ResponseHandler.bind(
  HttpClient.make(
    [
      RequestTransformer.setMethod("QUERY"),
      RequestTransformer.jsonContentType(),
      RequestTransformer.setBody(JSON.stringify({ name: "Ada" })),
    ],
    api,
  ),
  ResponseHandler.match({ 200: Body.json<Array<{ name: string }>>() }),
);
const { data: users } = await searchUsers("/users");
```

`UrlTransformer.appendQuery` adds URL query parameters independently of the HTTP method.

### Safe paths and debugging

Use `UrlTransformer.encodePathSegment(value)` for every untrusted value inserted into a URL pathname. It accepts a
raw segment, rejects delimiters, controls, dot segments and pre-encoded input, then encodes the
value exactly once.

`Debug.make(logger)` reports request method, redacted URL and headers, and whether a body exists. It
never reports request bodies or raw values of authorization, cookie, token, key, password, or
secret fields.

### Authentication

`RequestTransformer.basicAuth(username, password)` and `RequestTransformer.bearerAuth(token)` set
the `Authorization` header; Basic credentials are encoded as UTF-8. Pass `origins` to send the
credentials only to those origins. Requests to any other origin, including redirects
handled by `Redirect.make`, are sent without them. Without `origins`, a redirect followed by
`Redirect.make` to an origin other than the one the request started at is sent without them too:

```ts
const auth = RequestTransformer.bearerAuth(token, { origins: ["https://api.example.com"] });
```

### Retrying requests

`Retry.make(options)` retries failed requests. By default it:

- makes up to 3 retries (`maxRetries`) after the initial request,
- backs off exponentially from `delay` (1s, 2s, 4s), capped at `maxDelay` (30s); use
  `backoff: "constant"` or a function of the zero-based retry index to change this,
- retries only methods that are safe to repeat (`Retry.IDEMPOTENT_METHODS`: GET, HEAD,
  OPTIONS, QUERY, PUT, DELETE); set `methods: "*"` or your own list to change this,
- waits for `Retry-After` on 429 and 503 responses, and returns the response without retrying
  when it asks for longer than `maxRetryAfter` (60s); `respectRetryAfter: false` disables this,
- uses `Retry.defaultShouldRetry`: Fetch network failures, timeouts, and HTTP 408, 429, and 5xx
  responses, but not aborts, other 4xx responses, or unrelated exceptions. Once the request's own
  signal has aborted (including the caller's timeout), nothing is retried.

Requests that Fetch rejects as invalid, requests blocked by `AddressGuard`, and requests whose body
is a stream that cannot be sent again are never retried. Waiting ends as soon as the request's
abort signal fires, rejecting with its reason. `jitter` (0 to 1, default 0) randomizes that
fraction of each backoff delay so that many clients do not retry at the same moment; `1` is
"full jitter". `onRetry` observes each retry, and `Retry.attempts(responseOrError)` returns the
number of attempts made; a final `HttpError` carries it in `cause.attempts` as well.

```ts
const client = HttpClient.make([
  Retry.make({
    maxRetries: 5,
    delay: 200,
    jitter: 0.5,
    shouldRetry: (error, attempt) =>
      (error instanceof Response && error.status === 409) ||
      Retry.defaultShouldRetry(error, attempt),
  }),
]);
```

### Timeouts

`Timeout.make(ms)` aborts the request with a `TimeoutError` after `ms` milliseconds, while still
honoring the caller's signal. It is reported with kind `timeout`. The timer also covers
reading the body. Place it before `Retry.make` for a total budget, or after it for each attempt;
an attempt that times out is retried while the total budget remains:

```ts
const client = HttpClient.make([Timeout.make(10_000), Retry.make(), Timeout.make(3_000)]);
```

### Following redirects

`Redirect.make({ origins, max, stripHeaders, onRedirect })` follows redirects itself, so transformers
listed after it run for every hop. The built-in URL transformers (`baseUrl`, `prependPath`, `appendQuery`)
leave redirect URLs unchanged, so a client-wide `Redirect.make` works with per-request URL
transformers; custom URL-rewriting transformers after it run again for each redirect URL.
`Location` is resolved against the URL that was actually requested. It follows the Fetch rules for rewriting methods: 303 responses,
and 301 and 302 responses to POST, switch to GET and drop the body.

Only redirects within the origin the request started at are followed by default. List other origins
in `origins`, or pass `"*"` to allow any; a redirect to an origin that is not allowed, including an
`https:` to `http:` downgrade, rejects with a `redirect` error. When an allowed redirect changes the
origin, it removes `Redirect.CREDENTIAL_HEADERS` (Authorization, Cookie, Proxy-Authorization), or
the headers you list in `stripHeaders`. `basicAuth` and `bearerAuth` after it don't add
credentials back on those hops unless their own `origins` list the target. Other transformers after
it, such as `setHeader("X-Api-Key", key)`, run for every hop. To keep such a header from reaching
other allowed origins, set it before `Redirect.make` and list it in `stripHeaders`. Exceeding `max` (20) or a
redirect to a non-HTTP(S) URL rejects with a `redirect` error. Redirects whose body is a stream that cannot be sent again are not followed.
`onRedirect` receives each hop; throw from it to reject the request, or return `false` to get the
redirect response itself. `Redirect.hops(response)` lists the hops that were followed.

```ts
const client = HttpClient.make([
  Redirect.make({
    max: 5,
    origins: ["https://cdn.example.com"],
    onRedirect: (hop) => console.info(`Redirected to ${hop.to}`),
  }),
]);
```

Browsers hide redirect responses from scripts, so use `Redirect.make` in server runtimes.

### Node.js helpers

`@zemd/http-client/node` contains helpers that need Node.js modules:

- `NodeTransformer.setDispatcher(dispatcher)` sends requests through an undici `Agent`, `Pool`,
  or `ProxyAgent`.
- `AddressGuard` blocks requests to private, loopback, link-local, and other non-public addresses
  (SSRF protection). `AddressGuard.lookup()` is a `dns.lookup` replacement for the undici `connect`
  options that checks every resolved address at connect time, so DNS rebinding cannot bypass it.
  `AddressGuard.make()` is a transformer that rejects IP literal URLs and non-HTTP(S) URLs before
  sending. Both accept `allow(address, family)` for exceptions. `AddressGuard.isBlockedError(error)`
  recognizes their errors, and `AddressGuard.isPublicAddress(ip)` checks a single address.

```ts
import { HttpClient, Redirect } from "@zemd/http-client";
import { AddressGuard, NodeTransformer } from "@zemd/http-client/node";
import { Agent } from "undici";

const agent = new Agent({ connect: { lookup: AddressGuard.lookup() } });
const client = HttpClient.make([
  Redirect.make({ max: 5 }), // check every hop with the transformers below
  AddressGuard.make(),
  NodeTransformer.setDispatcher(agent),
]);
```

### Caching responses

`Cache.make(maxAge, maxEntries)` creates a bounded cache owned by that transformer. It caches GET
responses without consuming their bodies and returns response clones that retain the original
status, headers, and body. The key includes the URL, caller-supplied headers, credentials, mode,
and referrer settings. Failed responses, `Vary: *`, and responses with `Cache-Control: no-store`,
`Cache-Control: no-cache`, or `Cache-Control: private` are not stored.

QUERY requests bypass this cache because its keys do not include request bodies.

This is a small in-memory request cache, not a replacement for the browser HTTP cache. In
particular, browser-managed cookies are not visible in the cache key; do not use it for
user-specific responses unless the request carries an explicit differentiating header.

### Mocking requests in tests

`FetchMock` and its `fetchMock`, `addEndpointMock`, and `clearEndpointMocks` aliases are
deprecated and will be removed in the next major release. Any fetch-compatible function can be the
base client, so pass a stub to `HttpClient.make` instead:

```ts
import { HttpClient, UrlTransformer } from "@zemd/http-client";
import { mock } from "node:test";

const stub = mock.fn<HttpClient.Type>(async (input, init) => {
  const request = new Request(input, init);
  if (request.method === "GET" && new URL(request.url).pathname === "/users") {
    return Response.json([{ name: "Ada" }]);
  }
  return new Response(null, { status: 404 });
});
const api = HttpClient.make([UrlTransformer.baseUrl("https://example.com")], stub);
```

Until removal, `FetchMock.register()` matches string pathnames exactly and `RegExp` pathnames
against the whole pathname, and `FetchMock.clear()` resets the shared registry.

## License

`@zemd/http-client` released under the Apache 2.0 license

## Donate

[![](https://img.shields.io/static/v1?label=UNITED24&message=support%20Ukraine&color=blue)](https://u24.gov.ua/)
