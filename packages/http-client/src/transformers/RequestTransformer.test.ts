/**
 * Tests for immutable request method, header, and body transformations.
 *
 * @module transformers/RequestTransformer.test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HttpClient, RequestTransformer } from "../index.ts";

void describe("RequestTransformer", () => {
  void it("appends headers without changing reusable request options or headers", async (context) => {
    const headers = new Headers({ "X-Trace": "original" });
    const init = Object.freeze({ headers, credentials: "include" } as const);
    const fetch = context.mock.fn(
      async (_input: HttpClient.Params[0], options?: HttpClient.Params[1]) => {
        assert.notStrictEqual(options, init);
        assert.strictEqual(options?.credentials, "include");
        assert.strictEqual(new Headers(options?.headers).get("X-Trace"), "original, appended");
        return new Response();
      },
    );
    const client = HttpClient.make([RequestTransformer.appendHeader("X-Trace", "appended")], fetch);

    await client("https://example.com", init);
    await client("https://example.com", init);

    assert.strictEqual(headers.get("X-Trace"), "original");
    assert.strictEqual(init.headers, headers);
  });

  void it("sets the body without changing reusable request options", async (context) => {
    const init = Object.freeze({
      method: "POST",
      body: "original",
      credentials: "include",
    } as const);
    const fetch = context.mock.fn(
      async (_input: HttpClient.Params[0], options?: HttpClient.Params[1]) => {
        assert.notStrictEqual(options, init);
        assert.deepStrictEqual(options, { ...init, body: "replacement" });
        return new Response();
      },
    );

    await HttpClient.make([RequestTransformer.setBody("replacement")], fetch)(
      "https://example.com",
      init,
    );

    assert.strictEqual(init.body, "original");
  });

  void it("sets the method without changing reusable options", async (context) => {
    const init = Object.freeze({ method: "GET", credentials: "include" } as const);
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make([RequestTransformer.setMethod("PATCH")], fetch);

    await client("https://example.com", init);
    await client("https://example.com", init);

    assert.strictEqual(fetch.mock.callCount(), 2);
    for (const {
      arguments: [, options],
    } of fetch.mock.calls) {
      assert.notStrictEqual(options, init);
      assert.deepStrictEqual(options, { method: "PATCH", credentials: "include" });
    }
    assert.strictEqual(init.method, "GET");
  });

  void it("replaces the Content-Type with JSON while forwarding the supplied body unchanged", async (context) => {
    const headers = Object.freeze({ "Content-Type": "text/plain" });
    const init = Object.freeze({ method: "POST", headers });
    const body = new URLSearchParams({ name: "Ada" });
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    const client = HttpClient.make(
      [RequestTransformer.jsonContentType(), RequestTransformer.setBody(body)],
      fetch,
    );

    await client("https://example.com", init);

    const options = fetch.mock.calls[0]?.arguments[1];
    assert.strictEqual(new Headers(options?.headers).get("Content-Type"), "application/json");
    assert.strictEqual(options?.body, body);
    assert.strictEqual(options?.method, "POST");
    assert.deepStrictEqual(headers, { "Content-Type": "text/plain" });
  });

  const headersOf = async (
    transformers: ReadonlyArray<HttpClient.Transformer>,
    ...params: HttpClient.Params
  ): Promise<Headers> => {
    let headers = new Headers();
    await HttpClient.make(transformers, async (_input, init) => {
      headers = new Headers(init?.headers);
      return new Response();
    })(...params);
    return headers;
  };

  void it("sets, removes, and appends headers while keeping the headers of a Request input", async () => {
    const request = new Request("https://example.com", {
      headers: { "X-Kept": "1", "X-Replaced": "old", "X-Removed": "1" },
    });
    const headers = await headersOf(
      [
        RequestTransformer.setHeader("X-Replaced", "new"),
        RequestTransformer.removeHeader("X-Removed"),
        RequestTransformer.appendHeader("X-Kept", "2"),
        RequestTransformer.setUserAgent("agent/1.0"),
      ],
      request,
    );

    assert.deepStrictEqual(Object.fromEntries(headers), {
      "user-agent": "agent/1.0",
      "x-kept": "1, 2",
      "x-replaced": "new",
    });
  });

  void it("rejects invalid header names and values when the transformer is created", () => {
    assert.throws(() => {
      return RequestTransformer.appendHeader("Bad Name", "x");
    }, TypeError);
    assert.throws(() => {
      return RequestTransformer.setHeader("X-Value", "a\r\nInjected: 1");
    }, TypeError);
    assert.throws(() => {
      return RequestTransformer.setHeader("X-Value", "\u0100");
    }, TypeError);
    assert.doesNotThrow(() => {
      return RequestTransformer.setHeader("X-Ok", "caf\u00e9");
    });
    assert.throws(() => {
      return RequestTransformer.setMethod("GET /");
    }, TypeError);
  });

  void it("uppercases method names", async (context) => {
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    await HttpClient.make([RequestTransformer.setMethod("patch")], fetch)("https://example.com");

    assert.strictEqual(fetch.mock.calls[0]?.arguments[1]?.method, "PATCH");
  });

  void it("merges request options and replaces the signal", async (context) => {
    const signal = new AbortController().signal;
    const fetch = context.mock.fn(async (..._params: HttpClient.Params) => {
      return new Response();
    });
    await HttpClient.make(
      [RequestTransformer.mergeInit({ redirect: "manual" }), RequestTransformer.setSignal(signal)],
      fetch,
    )("https://example.com", { credentials: "omit" });

    assert.deepStrictEqual(fetch.mock.calls[0]?.arguments[1], {
      credentials: "omit",
      redirect: "manual",
      signal,
    });
  });

  void it("encodes Basic credentials as UTF-8 and rejects usernames with a colon", async () => {
    const headers = await headersOf(
      [RequestTransformer.basicAuth("Ad\u00e1", "p:ss")],
      "https://example.com",
    );

    assert.strictEqual(
      headers.get("Authorization"),
      `Basic ${Buffer.from("Ad\u00e1:p:ss", "utf8").toString("base64")}`,
    );
    assert.throws(() => {
      return RequestTransformer.basicAuth("a:b", "c");
    }, TypeError);
  });

  void it("sends credentials only to the listed origins", async () => {
    const auth = RequestTransformer.bearerAuth("secret", { origins: ["https://api.example.com/"] });

    const allowed = await headersOf([auth], "https://api.example.com/users");
    const other = await headersOf([auth], "https://evil.example.com/users");
    const relative = await headersOf([auth], "/users");

    assert.strictEqual(allowed.get("Authorization"), "Bearer secret");
    assert.strictEqual(other.has("Authorization"), false);
    assert.strictEqual(relative.has("Authorization"), false);
    assert.throws(() => {
      return RequestTransformer.bearerAuth("a\nb");
    }, TypeError);
  });
});
