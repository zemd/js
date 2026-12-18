/**
 * Tests for public aliases retained during migration to the namespace API.
 *
 * @module legacy/compatibility.test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as api from "../index.ts";
import { compose } from "./compose.ts";
import { createEndpoint } from "./endpoint.ts";
import { addEndpointMock, clearEndpointMocks, fetchMock } from "./fetchMock.ts";
import * as transformers from "./transformers.ts";

void describe("compatibility exports", () => {
  void it("preserves client, endpoint, and mock aliases at the original entry points", () => {
    assert.strictEqual(api.compose, compose);
    assert.strictEqual(api.createEndpoint, createEndpoint);
    assert.strictEqual(fetchMock, api.FetchMock.fetch);
    assert.strictEqual(api.fetchMock, api.FetchMock.fetch);
    assert.strictEqual(addEndpointMock, api.FetchMock.register);
    assert.strictEqual(api.addEndpointMock, api.FetchMock.register);
    assert.strictEqual(clearEndpointMocks, api.FetchMock.clear);
    assert.strictEqual(api.clearEndpointMocks, api.FetchMock.clear);
  });

  void it("createEndpoint decodes 2xx responses and rejects other statuses", async () => {
    const client = async (input: string | URL | Request): Promise<Response> => {
      const { pathname } = new URL(String(input));
      if (pathname === "/missing") {
        return new Response("gone", { status: 404 });
      }
      return pathname === "/empty" ? new Response(null, { status: 204 }) : Response.json({ ok: 1 });
    };
    const json = createEndpoint(
      [api.UrlTransformer.baseUrl("https://example.com")],
      undefined,
      client,
    );
    const text = createEndpoint([], { parseResponse: "text" }, client);

    assert.deepStrictEqual(await json<{ ok: number }>("/users"), { ok: 1 });
    assert.strictEqual(await text<string>("https://example.com/users"), '{"ok":1}');
    assert.strictEqual((await json<Response>("/empty")).status, 204);
    await assert.rejects(json("/missing"), (error: unknown) => {
      assert.ok(api.HttpError.is(error, "status"));
      assert.strictEqual(error.cause.body, "gone");
      return true;
    });
  });

  for (const [name, rootAlias, transformersAlias, replacement] of [
    ["method", api.method, transformers.method, api.RequestTransformer.setMethod],
    ["header", api.header, transformers.header, api.RequestTransformer.appendHeader],
    ["json", api.json, transformers.json, api.RequestTransformer.jsonContentType],
    ["body", api.body, transformers.body, api.RequestTransformer.setBody],
    ["query", api.query, transformers.query, api.UrlTransformer.appendQuery],
    [
      "pathSegment",
      api.pathSegment,
      transformers.pathSegment,
      api.UrlTransformer.encodePathSegment,
    ],
    ["cache", api.cache, transformers.cache, api.Cache.make],
    ["debug", api.debug, transformers.debug, api.Debug.make],
  ] as const) {
    void it(`keeps ${name} as an alias of its namespace operation`, () => {
      assert.strictEqual(rootAlias, replacement);
      assert.strictEqual(transformersAlias, replacement);
    });
  }
});
