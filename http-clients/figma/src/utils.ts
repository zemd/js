import { HttpError, RequestTransformer, type HttpClient } from "@zemd/http-client";

const FIGMA_ORIGIN = "https://api.figma.com";

export const figmaToken = (value: string): HttpClient.Transformer => {
  const authenticated = RequestTransformer.setHeader("X-Figma-Token", value);
  return async (fetchFn, ...params) => {
    const [input, init] = params;
    const url = new URL(input instanceof Request ? input.url : input.toString());
    if (url.origin !== FIGMA_ORIGIN) {
      // `invalidRequest` is never retried by `Retry.make`, unlike a plain TypeError.
      throw new Error(`Refusing to send a Figma token to ${url.origin}.`, {
        cause: HttpError.make({
          kind: "invalidRequest",
          request: {
            url: url.href,
            method: (
              init?.method ?? (input instanceof Request ? input.method : "GET")
            ).toUpperCase(),
          },
        }),
      });
    }
    return authenticated(fetchFn, ...params);
  };
};
