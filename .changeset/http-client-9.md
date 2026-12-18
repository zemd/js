---
"@zemd/http-client": major
"@zemd/figma-rest-api": minor
"@zemd/flickr-rest-api": minor
---

`@zemd/http-client`: replace `Fetcher` with `HttpClient` + `ResponseHandler`/`Body` decoders and `FetcherError` with `HttpError` (plain `Error` whose `cause.kind` is `network`, `timeout`, `aborted`, `invalidRequest`, `redirect`, `status`, `validation`, or `unexpected`). Add `Timeout`, `Redirect`, `basicAuth`/`bearerAuth`, `UrlTransformer.baseUrl`, body size limits, and SSRF protection via `@zemd/http-client/node`. `Retry` now backs off exponentially, retries only idempotent methods, and honors `Retry-After`. `FetchMock` and the mock helpers are deprecated.

`@zemd/figma-rest-api`, `@zemd/flickr-rest-api`: migrate to the new `@zemd/http-client`; non-2xx responses reject with an `HttpError` of kind `status`. Figma's `figmaToken()` replaces the `X-Figma-Token` header and rejects other origins; Flickr's `opts.url` must be absolute and extra query values must be strings, numbers, or booleans.
