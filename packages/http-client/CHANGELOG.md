# @zemd/http-client

## 8.0.1

### Patch Changes

- Update dependencies and build tooling.

## 8.0.0

### Major Changes

- `@zemd/http-client`: replace `Fetcher` with `HttpClient` + `ResponseHandler`/`Body` decoders and `FetcherError` with `HttpError` (plain `Error` whose `cause.kind` is `network`, `timeout`, `aborted`, `invalidRequest`, `redirect`, `status`, `validation`, or `unexpected`). Add `Timeout`, `Redirect`, `basicAuth`/`bearerAuth`, `UrlTransformer.baseUrl`, body size limits, and SSRF protection via `@zemd/http-client/node`. `Retry` now backs off exponentially, retries only idempotent methods, and honors `Retry-After`. `FetchMock` and the mock helpers are deprecated.

  `@zemd/figma-rest-api`, `@zemd/flickr-rest-api`: migrate to the new `@zemd/http-client`; non-2xx responses reject with an `HttpError` of kind `status`. Figma's `figmaToken()` replaces the `X-Figma-Token` header and rejects other origins; Flickr's `opts.url` must be absolute and extra query values must be strings, numbers, or booleans.

## 7.0.0

### Major Changes

- Introduce new namespace api

### Patch Changes

- Update dependencies

## 6.0.0

### Major Changes

- Encode untrusted URL path segments and replace raw debug payloads with redacted metadata that never includes request bodies.

## 5.0.0

### Major Changes

- Preserve Request options during URL transforms, make retries policy-driven, cache full Response clones with bounded request-aware storage, and require explicit RegExp mock patterns.

## 4.1.0

### Minor Changes

- `method()` now rejects names that are not valid RFC 9110 tokens, throwing a `TypeError`
  instead of forwarding characters such as CR, LF or NUL into `RequestInit.method`. This
  closes a request smuggling vector for callers that build the method from untrusted input
  and pass the request to a custom `fetch` implementation that does not validate it itself.

## 4.0.7

### Patch Changes

- 9db831d: Update dependencies

## 4.0.6

### Patch Changes

- 66436da: avoid parsing response if no content status is sent

## 4.0.5

### Patch Changes

- f94f8c3: proper handling errors inside endpoint

## 4.0.4

### Patch Changes

- 44ca01c: use RegExp in mocks for matching pathnames

## 4.0.3

### Patch Changes

- 4e28929: add simple fetchMock implementation

## 4.0.2

### Patch Changes

- 9963098: pass fetchFn in createEndpoint parameters

## 4.0.1

### Patch Changes

- 00526be: fix build script

## 4.0.0

### Major Changes

- 0fd0294: Simplified new http-client, generate figma from openapi spec

## 3.0.1

### Patch Changes

- 4dfc2a3: improving debug transformer

## 3.0.0

### Major Changes

- 3772bdf: improving type safety for getting results instead Response, adding tests

## 2.0.0

### Major Changes

- 01691d6: Make it possible to map and validate response, and make typescript to highlight proper types

## 1.0.0

### Major Changes

- 0462a93: initial version
