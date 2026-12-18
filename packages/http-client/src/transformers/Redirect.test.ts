/**
 * Tests for manual redirect handling.
 *
 * @module transformers/Redirect.test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HttpError, HttpClient, Redirect, RequestTransformer, UrlTransformer } from "../index.ts";

const redirect = (status: number, location: string): Response => {
  return new Response(null, { status, headers: { Location: location } });
};

void describe("Redirect.make", () => {
  void it("switches to GET for 303, strips credentials across origins, and records hops", async (context) => {
    const fetch = context.mock.fn<HttpClient.Type>(async () => {
      return new Response("done");
    });
    fetch.mock.mockImplementationOnce(async () => {
      return redirect(303, "/next");
    }, 0);
    fetch.mock.mockImplementationOnce(async () => {
      return redirect(307, "https://other.example/final");
    }, 1);
    const client = HttpClient.make(
      [
        Redirect.make({ origins: ["https://other.example"] }),
        RequestTransformer.setHeader("X-Hop", "1"),
      ],
      fetch,
    );

    const response = await client("https://example.com/start", {
      method: "POST",
      body: "payload",
      headers: { Authorization: "Bearer secret", "Content-Type": "text/plain" },
    });

    assert.strictEqual(await response.text(), "done");
    const calls = fetch.mock.calls.map(({ arguments: [input, init] }) => {
      return {
        url: input instanceof Request ? input.url : input.toString(),
        method: init?.method ?? "GET",
        body: init?.body,
        headers: Object.fromEntries(new Headers(init?.headers)),
        redirect: init?.redirect,
      };
    });
    assert.deepStrictEqual(calls, [
      {
        url: "https://example.com/start",
        method: "POST",
        body: "payload",
        headers: { authorization: "Bearer secret", "content-type": "text/plain", "x-hop": "1" },
        redirect: "manual",
      },
      {
        url: "https://example.com/next",
        method: "GET",
        body: undefined,
        headers: { authorization: "Bearer secret", "x-hop": "1" },
        redirect: "manual",
      },
      {
        url: "https://other.example/final",
        method: "GET",
        body: undefined,
        headers: { "x-hop": "1" },
        redirect: "manual",
      },
    ]);
    assert.deepStrictEqual(Redirect.hops(response), [
      {
        from: "https://example.com/start",
        to: "https://example.com/next",
        status: 303,
        method: "GET",
      },
      {
        from: "https://example.com/next",
        to: "https://other.example/final",
        status: 307,
        method: "GET",
      },
    ]);
  });

  void it("rejects with a redirect error after too many hops", async () => {
    const fetcher = HttpClient.make([Redirect.make({ max: 2 })], async () => {
      return redirect(302, "/loop?token=secret");
    });

    await assert.rejects(fetcher("https://example.com/loop?token=secret"), (error: unknown) => {
      assert.ok(HttpError.is(error));
      assert.strictEqual(error.cause.kind, "redirect");
      assert.strictEqual(error.cause.status, 302);
      assert.match(error.message, /Too many redirects/);
      assert.doesNotMatch(error.message, /secret/);
      return true;
    });
  });

  void it("rejects redirects to other origins, including downgrades, unless allowed", async () => {
    for (const location of ["https://other.example/", "http://example.com/"]) {
      const fetcher = HttpClient.make([Redirect.make()], async () => {
        return redirect(302, location);
      });
      await assert.rejects(fetcher("https://example.com/start"), (error: unknown) => {
        assert.ok(HttpError.is(error, "redirect"));
        assert.match(error.message, /disallowed origin/);
        return true;
      });
    }
    const fetch = async (input: string | URL | Request): Promise<Response> => {
      return String(input).startsWith("https://example.com")
        ? redirect(302, "https://any.example/")
        : new Response("done");
    };
    const response = await HttpClient.make(
      [Redirect.make({ origins: "*" })],
      fetch,
    )("https://example.com/");
    assert.strictEqual(await response.text(), "done");
  });

  void it("keeps credential transformers after it from re-adding credentials on other origins", async (context) => {
    const fetch = context.mock.fn<HttpClient.Type>(async (input) => {
      const url = String(input);
      return url === "https://example.com/start"
        ? redirect(302, "/same")
        : url === "https://example.com/same"
          ? redirect(302, "https://other.example/final")
          : new Response("done");
    });
    await HttpClient.make(
      [
        Redirect.make({ origins: ["https://other.example"] }),
        RequestTransformer.bearerAuth("secret"),
        RequestTransformer.basicAuth("user", "pw", { origins: ["https://example.com"] }),
      ],
      fetch,
    )("https://example.com/start");

    assert.deepStrictEqual(
      fetch.mock.calls.map(({ arguments: [input, init] }) => {
        return [String(input), new Headers(init?.headers).get("Authorization")];
      }),
      [
        ["https://example.com/start", "Basic dXNlcjpwdw=="],
        ["https://example.com/same", "Basic dXNlcjpwdw=="],
        ["https://other.example/final", null],
      ],
    );
  });

  void it("returns the redirect when onRedirect declines or the body cannot be replayed", async (context) => {
    const fetch = context.mock.fn<HttpClient.Type>(async () => {
      return redirect(307, "/next");
    });
    const declined = await HttpClient.make(
      [
        Redirect.make({
          onRedirect: () => {
            return false;
          },
        }),
      ],
      fetch,
    )("https://example.com");
    const streamed = await HttpClient.make([Redirect.make()], fetch)("https://example.com", {
      method: "PUT",
      body: new ReadableStream(),
      duplex: "half",
    } as RequestInit);

    assert.strictEqual(declined.status, 307);
    assert.strictEqual(streamed.status, 307);
    assert.strictEqual(fetch.mock.callCount(), 2);
    assert.deepStrictEqual(Redirect.hops(declined), []);
  });

  void it("resolves Location against the requested URL and skips URL transformers on hops", async (context) => {
    const fetch = context.mock.fn<HttpClient.Type>(async () => {
      return new Response("done");
    });
    fetch.mock.mockImplementationOnce(async (input) => {
      const response = redirect(302, "next");
      Object.defineProperty(response, "url", {
        value: input instanceof Request ? input.url : input.toString(),
      });
      return response;
    }, 0);

    const response = await HttpClient.make(
      [
        Redirect.make(),
        UrlTransformer.baseUrl("https://api.example.com"),
        UrlTransformer.appendQuery({ page: 1 }),
      ],
      fetch,
    )("/v1/users");

    assert.strictEqual(await response.text(), "done");
    assert.strictEqual(fetch.mock.calls[1]?.arguments[0], "https://api.example.com/v1/next");
    assert.deepStrictEqual(
      Redirect.hops(response).map(({ from, to }) => {
        return [from, to];
      }),
      [["https://api.example.com/v1/users?page=1", "https://api.example.com/v1/next"]],
    );
  });

  void it("releases the redirect body when onRedirect rejects the hop", async () => {
    let cancelled = false;
    const failure = new Error("origin not allowed");
    const client = HttpClient.make(
      [
        Redirect.make({
          origins: "*",
          onRedirect: () => {
            throw failure;
          },
        }),
      ],
      async () => {
        return new Response(
          new ReadableStream({
            cancel: () => {
              return void (cancelled = true);
            },
          }),
          {
            status: 302,
            headers: { Location: "https://elsewhere.example/" },
          },
        );
      },
    );

    await assert.rejects(client("https://example.com"), (error: unknown) => {
      return HttpError.is(error, "unexpected") && error.cause.originalError === failure;
    });
    assert.strictEqual(cancelled, true);
  });
});
