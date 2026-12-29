# @zemd/figma-rest-api

## 3.1.1

### Patch Changes

- Update dependencies and build tooling.

- Updated dependencies:
  - @zemd/http-client@8.0.1

## 3.1.0

### Minor Changes

- `@zemd/http-client`: replace `Fetcher` with `HttpClient` + `ResponseHandler`/`Body` decoders and `FetcherError` with `HttpError` (plain `Error` whose `cause.kind` is `network`, `timeout`, `aborted`, `invalidRequest`, `redirect`, `status`, `validation`, or `unexpected`). Add `Timeout`, `Redirect`, `basicAuth`/`bearerAuth`, `UrlTransformer.baseUrl`, body size limits, and SSRF protection via `@zemd/http-client/node`. `Retry` now backs off exponentially, retries only idempotent methods, and honors `Retry-After`. `FetchMock` and the mock helpers are deprecated.

  `@zemd/figma-rest-api`, `@zemd/flickr-rest-api`: migrate to the new `@zemd/http-client`; non-2xx responses reject with an `HttpError` of kind `status`. Figma's `figmaToken()` replaces the `X-Figma-Token` header and rejects other origins; Flickr's `opts.url` must be absolute and extra query values must be strings, numbers, or booleans.

### Patch Changes

- Updated dependencies:
  - @zemd/http-client@8.0.0

## 3.0.28

### Patch Changes

- Update dependencies

- Migrate the Figma and Flickr clients to the namespace API of `@zemd/http-client`,
  including Figma API generation, without changing client behavior.

- Updated dependencies:
  - @zemd/http-client@7.0.0

## 3.0.27

### Patch Changes

- Regenerate the Figma REST API client from the updated API specification.

## 3.0.26

### Patch Changes

- Encode every generated path identifier and refuse to forward Figma tokens outside api.figma.com.

- Updated dependencies:
  - @zemd/http-client@6.0.0

## 3.0.25

### Patch Changes

- Updated dependencies:
  - @zemd/http-client@5.0.0

## 3.0.24

### Patch Changes

- Updated dependencies:
  - @zemd/http-client@4.1.0

## 3.0.23

### Patch Changes

- af757cc: Update dependencies

## 3.0.22

### Patch Changes

- 9db831d: Update dependencies
- Updated dependencies [9db831d]
  - @zemd/http-client@4.0.7

## 3.0.21

### Patch Changes

- 1fe1d44: Update dependencies

## 3.0.20

### Patch Changes

- 779f44a: Update figma api spec

## 3.0.19

### Patch Changes

- 0d67c90: deps: figma-spec-api update

## 3.0.18

### Patch Changes

- 05722d1: bump deps

## 3.0.17

### Patch Changes

- Updated dependencies [66436da]
  - @zemd/http-client@4.0.6

## 3.0.16

### Patch Changes

- a060ab5: bump dependencies

## 3.0.15

### Patch Changes

- Updated dependencies [f94f8c3]
  - @zemd/http-client@4.0.5

## 3.0.14

### Patch Changes

- 61670af: update dependencies

## 3.0.13

### Patch Changes

- Updated dependencies [44ca01c]
  - @zemd/http-client@4.0.4

## 3.0.12

### Patch Changes

- Updated dependencies [4e28929]
  - @zemd/http-client@4.0.3

## 3.0.11

### Patch Changes

- Updated dependencies [9963098]
  - @zemd/http-client@4.0.2

## 3.0.10

### Patch Changes

- 742f9a4: update deps

## 3.0.9

### Patch Changes

- 3744df9: update figma types

## 3.0.8

### Patch Changes

- 10cbd9e: update deps

## 3.0.7

### Patch Changes

- 0d0bd03: update deps

## 3.0.6

### Patch Changes

- a65d03b: Update deps

## 3.0.5

### Patch Changes

- 7268651: Update Readme.md

## 3.0.4

### Patch Changes

- 2c05de9: update openapi.json

## 3.0.3

### Patch Changes

- 6233c4d: update deps

## 3.0.2

### Patch Changes

- 1e2fc45: accept initial transformers for api client factory

## 3.0.1

### Patch Changes

- 00526be: fix build script
- Updated dependencies [00526be]
  - @zemd/http-client@4.0.1

## 3.0.0

### Major Changes

- 0fd0294: Simplified new http-client, generate figma from openapi spec

### Patch Changes

- Updated dependencies [0fd0294]
  - @zemd/http-client@4.0.0

## 2.0.0

### Major Changes

- 3772bdf: improving type safety for getting results instead Response, adding tests

### Patch Changes

- Updated dependencies [3772bdf]
  - @zemd/http-client@3.0.0

## 1.0.2

### Patch Changes

- Updated dependencies [01691d6]
  - @zemd/http-client@2.0.0

## 1.0.1

### Patch Changes

- 5ccd640: updating dependency version

## 1.0.0

### Major Changes

- 0462a93: initial version

### Patch Changes

- Updated dependencies [0462a93]
  - @zemd/http-client@1.0.0
