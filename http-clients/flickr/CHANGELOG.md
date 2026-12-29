# @zemd/flickr-rest-api

## 2.1.1

### Patch Changes

- Update dependencies and build tooling.

- Updated dependencies:
  - @zemd/http-client@8.0.1

## 2.1.0

### Minor Changes

- `@zemd/http-client`: replace `Fetcher` with `HttpClient` + `ResponseHandler`/`Body` decoders and `FetcherError` with `HttpError` (plain `Error` whose `cause.kind` is `network`, `timeout`, `aborted`, `invalidRequest`, `redirect`, `status`, `validation`, or `unexpected`). Add `Timeout`, `Redirect`, `basicAuth`/`bearerAuth`, `UrlTransformer.baseUrl`, body size limits, and SSRF protection via `@zemd/http-client/node`. `Retry` now backs off exponentially, retries only idempotent methods, and honors `Retry-After`. `FetchMock` and the mock helpers are deprecated.

  `@zemd/figma-rest-api`, `@zemd/flickr-rest-api`: migrate to the new `@zemd/http-client`; non-2xx responses reject with an `HttpError` of kind `status`. Figma's `figmaToken()` replaces the `X-Figma-Token` header and rejects other origins; Flickr's `opts.url` must be absolute and extra query values must be strings, numbers, or booleans.

### Patch Changes

- Updated dependencies:
  - @zemd/http-client@8.0.0

## 2.0.3

### Patch Changes

- Update dependencies

- Migrate the Figma and Flickr clients to the namespace API of `@zemd/http-client`,
  including Figma API generation, without changing client behavior.

- Updated dependencies:
  - @zemd/http-client@7.0.0

## 2.0.2

### Patch Changes

- Prevent debug logging from exposing Flickr API keys.

- Updated dependencies:
  - @zemd/http-client@6.0.0

## 2.0.1

### Patch Changes

- Updated dependencies:
  - @zemd/http-client@5.0.0

## 2.0.0

### Major Changes

- Sync the `@zemd/http-client` dependency with its latest release. The updated client
  changes the request building and response handling contracts, so this is a breaking
  change for consumers of `@zemd/flickr-rest-api`.

### Patch Changes

- Updated dependencies:
  - @zemd/http-client@4.1.0

## 1.0.3

### Patch Changes

- 4734f88: Update dependencies

## 1.0.2

### Patch Changes

- 9db831d: Update dependencies
- Updated dependencies [9db831d]
  - @zemd/http-client@4.0.7

## 1.0.1

### Patch Changes

- 0fd0294: freeze deps version
- Updated dependencies [0fd0294]
  - @zemd/http-client@4.0.0

## 1.0.0

### Major Changes

- 3772bdf: improving type safety for getting results instead Response, adding tests

### Patch Changes

- Updated dependencies [3772bdf]
  - @zemd/http-client@3.0.0

## 0.0.2

### Patch Changes

- Updated dependencies [01691d6]
  - @zemd/http-client@2.0.0

## 0.0.1

### Patch Changes

- 4023ba4: initial version
