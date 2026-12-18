/**
 * Tests for URL path and query transformations.
 *
 * @module transformers/UrlTransformer.test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HttpClient, UrlTransformer } from "../index.ts";

void describe("UrlTransformer", () => {
  void it("copies URL inputs and appends duplicate query keys without changing options", async (context) => {
    const input = new URL("https://example.com/users?tag=first#section");
    const init = Object.freeze({ credentials: "include" } as const);
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make(
      [
        UrlTransformer.prependPath("/v1"),
        UrlTransformer.appendQuery({ tag: "second", name: "Ada Lovelace" }),
      ],
      fetch,
    );

    await client(input, init);
    await client(input, init);

    assert.strictEqual(fetch.mock.callCount(), 2);
    for (const {
      arguments: [url, options],
    } of fetch.mock.calls) {
      assert.ok(url instanceof URL);
      if (!(url instanceof URL)) {
        throw new TypeError("expected a URL input");
      }
      assert.notStrictEqual(url, input);
      assert.strictEqual(
        url.href,
        "https://example.com/v1/users?tag=first&tag=second&name=Ada+Lovelace#section",
      );
      assert.strictEqual(options, init);
    }
    assert.strictEqual(input.href, "https://example.com/users?tag=first#section");
  });

  void it("appends query parameters to relative paths", async (context) => {
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make(
      [UrlTransformer.prependPath("/v1"), UrlTransformer.appendQuery({ tag: "second", q: "a&b" })],
      fetch,
    );

    await client("/users?tag=first");

    assert.deepStrictEqual(fetch.mock.calls[0]?.arguments, [
      "/v1/users?tag=first&tag=second&q=a%26b",
      undefined,
    ]);
  });

  void it("expands arrays, skips undefined values, and accepts URLSearchParams", async (context) => {
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    await HttpClient.make(
      [
        UrlTransformer.appendQuery({ id: [1, 2], active: true, missing: undefined }),
        UrlTransformer.appendQuery(new URLSearchParams([["q", "x"]])),
      ],
      fetch,
    )("https://example.com/items");

    assert.strictEqual(
      fetch.mock.calls[0]?.arguments[0],
      "https://example.com/items?id=1&id=2&active=true&q=x",
    );
  });

  void it("keeps the existing query exactly as written", async (context) => {
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make([UrlTransformer.appendQuery({ x: "a b" })], fetch);

    await client("https://example.com/p?sig=a%20b&list=a,b");
    await client("/p?sig=a%20b#top");

    assert.strictEqual(
      fetch.mock.calls[0]?.arguments[0],
      "https://example.com/p?sig=a%20b&list=a,b&x=a+b",
    );
    assert.strictEqual(fetch.mock.calls[1]?.arguments[0], "/p?sig=a%20b&x=a+b#top");
  });

  void it("joins prepended paths with exactly one slash", async (context) => {
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make([UrlTransformer.prependPath("/v1/")], fetch);

    await client("users");
    await client("https://example.com/users");

    assert.strictEqual(fetch.mock.calls[0]?.arguments[0], "/v1/users");
    assert.strictEqual(fetch.mock.calls[1]?.arguments[0], "https://example.com/v1/users");
    assert.throws(() => {
      return UrlTransformer.prependPath("https://example.com");
    }, TypeError);
  });

  void it("resolves relative URLs against a base URL and leaves absolute URLs unchanged", async (context) => {
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make(
      [UrlTransformer.baseUrl("https://api.example.com/v1/?key=1")],
      fetch,
    );

    await client("/users/1?q=x#top");
    await client("");
    await client("https://other.example.com/x");

    assert.deepStrictEqual(
      fetch.mock.calls.map(({ arguments: [url] }) => {
        return url;
      }),
      [
        "https://api.example.com/v1/users/1?key=1&q=x#top",
        "https://api.example.com/v1/?key=1",
        "https://other.example.com/x",
      ],
    );
    assert.throws(() => {
      return UrlTransformer.baseUrl("/relative");
    }, TypeError);
  });
});
