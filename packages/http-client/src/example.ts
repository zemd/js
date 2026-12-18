/**
 * Example of composing OAuth token retrieval and authenticated API clients.
 *
 * @module example
 */

import { Body, HttpClient, RequestTransformer, ResponseHandler, UrlTransformer } from "./index.ts";

type Token = {
  access_token: string;
  scope: string;
  expires_at: number;
};

const isExpired = (token: Token): boolean => {
  return token.expires_at - Date.now() < 0;
};

const createOAuth2Client = (opts: {
  debug?: boolean;
  credentials: { client_id: string; client_secret: string; audience: string };
}) => {
  const auth = HttpClient.make([UrlTransformer.baseUrl("https://auth.example.com/oauth")]);
  const readToken = ResponseHandler.match({ 200: Body.json<Token>() });

  let cachedToken: Token | null = null;
  const fetchToken = async (payload: {
    client_id: string;
    client_secret: string;
    audience: string;
    //...
  }) => {
    const client = HttpClient.make(
      [RequestTransformer.setMethod("POST"), RequestTransformer.setBody(JSON.stringify(payload))],
      auth,
    );
    const { data } = await ResponseHandler.bind(client, readToken)("/token");
    return data;
  };

  return {
    token: async (skipCache: boolean = false): Promise<Token> => {
      if (!cachedToken || skipCache || isExpired(cachedToken)) {
        const data = await fetchToken(opts.credentials);
        cachedToken = data;
      }
      return cachedToken;
    },
  };
};

const bearerToken = (
  oauthClient: ReturnType<typeof createOAuth2Client>,
): HttpClient.Transformer => {
  return async (fetchFn: HttpClient.Type, ...args: HttpClient.Params) => {
    const [input, init] = args;
    const token = await oauthClient.token();

    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${token.access_token}`);

    return fetchFn(input, {
      ...init,
      headers,
    });
  };
};

type ActionResponse = {
  hello: string;
};
const createApiSdk = (oauthClient: ReturnType<typeof createOAuth2Client>) => {
  const api = HttpClient.make([
    UrlTransformer.baseUrl("https://api.example.com"),
    bearerToken(oauthClient),
  ]);
  const someAction = ResponseHandler.bind(
    api,
    ResponseHandler.match({
      200: Body.json<ActionResponse>(),
      404: Body.empty(),
    }),
  );
  return {
    someAction: async (param: number): Promise<ActionResponse | null> => {
      const result = await someAction(`/some/path/${param}`);
      return result.status === 200 ? result.data : null;
    },
  };
};

const oauth = createOAuth2Client({
  credentials: {
    audience: "test",
    client_id: "asdasd",
    client_secret: "asdasdasd",
  },
});
const sdk = createApiSdk(oauth);

const result = await sdk.someAction(123);
console.log(result);
