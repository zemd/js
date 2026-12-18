# @zemd/flickr-rest-api

This is a Flickr API implementation for javascript projects.

**WARNING**: This is a work in progress and not all API methods are implemented yet.

## Installation

```sh
bun add @zemd/flickr-rest-api
npm install @zemd/flickr-rest-api
yarn add @zemd/flickr-rest-api
pnpm add @zemd/flickr-rest-api
```

## Usage

```ts
import { flickr } from "@zemd/flickr-rest-api";

const client = flickr("your-flickr-api-key");
const photos = await client.photosets.getPhotos({ ... params ... });
console.log(photos);
```

`opts.url` must be an absolute URL; endpoint paths are resolved against it with
`UrlTransformer.baseUrl` from `@zemd/http-client`.

### Errors

Flickr reports API failures inside 200 responses (`stat: "fail"`), so those bodies are returned
as data. Non-2xx responses and transport failures reject with a native `Error` whose `cause` is
an `@zemd/http-client` `HttpError`:

```ts
import { HttpError } from "@zemd/http-client";

try {
  await client.photosets.getList({});
} catch (error) {
  if (HttpError.is(error, "status")) {
    console.error(error.cause.status, error.cause.body);
  }
  throw error;
}
```

## Implemented API Methods

See documentation [https://www.flickr.com/services/api/](https://www.flickr.com/services/api/)

- [x] activity
- [ ] auth
- [ ] auth.oauth
- [ ] blogs
- [ ] cameras
- [ ] collections
- [ ] commons
- [ ] contacts
- [ ] favorites
- [ ] galleries
- [ ] groups.discuss.replies
- [ ] groups.discuss.topics
- [ ] groups
- [ ] groups.members
- [ ] groups.pools
- [ ] interestingness
- [ ] machinetags
- [ ] panda
- [ ] people
- [ ] photos
- [ ] photos.comments
- [ ] photos.geo
- [ ] photos.licenses
- [ ] photos.notes
- [ ] photos.people
- [ ] photos.suggestions
- [ ] photos.transform
- [ ] photos.upload
- [x] photosets
- [ ] photosets.comments
- [ ] places
- [ ] prefs
- [ ] profile
- [ ] push
- [ ] reflection
- [ ] stats
- [ ] tags
- [ ] test
- [ ] testimonials
- [ ] urls

## License

`@zemd/flickr-rest-api` released under the Apache 2.0 license

## Donate

[![](https://img.shields.io/badge/patreon-donate-yellow.svg)](https://www.patreon.com/red_rabbit)
[![](https://img.shields.io/static/v1?label=UNITED24&message=support%20Ukraine&color=blue)](https://u24.gov.ua/)
