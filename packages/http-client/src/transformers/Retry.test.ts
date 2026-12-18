/**
 * Tests for retry decisions and response ownership through the namespace API.
 *
 * @module transformers/Retry.test
 */

import { advanceTimersByTime } from "@zemd/testing";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HttpClient, HttpError, Retry, Timeout } from "../index.ts";

void describe("Retry.make", () => {
  void it("retries network failures classified by the default Transport client", async (context) => {
    const fetch = context.mock.method(globalThis, "fetch", async () => {
      return new Response("ok");
    });
    fetch.mock.mockImplementationOnce(async () => {
      throw new TypeError("offline");
    });

    const response = await HttpClient.make([Retry.make({ maxRetries: 1, delay: 0 })])(
      "https://example.com",
    );

    assert.strictEqual(await response.text(), "ok");
    assert.strictEqual(fetch.mock.callCount(), 2);
  });

  void it("does not retry aborts and keeps the original error as the cause", async (context) => {
    const failure = new DOMException("cancelled", "AbortError");
    const fetch = context.mock.fn(async () => {
      throw failure;
    });
    const client = HttpClient.make([Retry.make({ maxRetries: 3, delay: 0 })], fetch);

    await assert.rejects(client("https://example.com"), (error: unknown) => {
      return HttpError.is(error, "aborted") && error.cause.originalError === failure;
    });
    assert.strictEqual(fetch.mock.callCount(), 1);
  });

  void it("returns the final failed response with its body readable after exhausting retries", async (context) => {
    const first = new Response("discarded", { status: 503 });
    const last = new Response("final failure", { status: 503 });
    const fetch = context.mock.fn(async () => {
      return last;
    });
    fetch.mock.mockImplementationOnce(async () => {
      return first;
    });

    const response = await HttpClient.make(
      [Retry.make({ maxRetries: 1, delay: 0 })],
      fetch,
    )("https://example.com");

    assert.strictEqual(fetch.mock.callCount(), 2);
    assert.strictEqual(first.bodyUsed, true);
    assert.strictEqual(response, last);
    assert.strictEqual(response.bodyUsed, false);
    assert.strictEqual(await response.text(), "final failure");
  });

  void it("passes one-based attempts to the predicate and cancels discarded bodies before retrying", async (context) => {
    const cancel = context.mock.fn(() => {});
    const first = new Response(new ReadableStream({ cancel }), { status: 429 });
    const second = new Response("still limited", { status: 429 });
    const fetch = context.mock.fn(async () => {
      assert.strictEqual(cancel.mock.callCount(), 1);
      return second;
    });
    fetch.mock.mockImplementationOnce(async () => {
      return first;
    });
    const predicate = context.mock.fn<Retry.ShouldRetry>((error, attempt) => {
      return error instanceof Response && attempt === 1;
    });
    const client = HttpClient.make(
      [Retry.make({ maxRetries: 3, delay: 0, backoff: "constant", shouldRetry: predicate })],
      fetch,
    );

    assert.strictEqual(await client("https://example.com"), second);
    assert.deepStrictEqual(
      predicate.mock.calls.map(({ arguments: args }) => {
        return args;
      }),
      [
        [first, 1],
        [second, 2],
      ],
    );
    assert.strictEqual(fetch.mock.callCount(), 2);
    assert.strictEqual(await second.text(), "still limited");
  });

  void it("skips the retry predicate and preserves the response when retries are disabled", async (context) => {
    const response = new Response("unavailable", { status: 503 });
    const fetch = context.mock.fn(async () => {
      return response;
    });
    const predicate = context.mock.fn<Retry.ShouldRetry>(() => {
      return true;
    });

    assert.strictEqual(
      await HttpClient.make(
        [Retry.make({ maxRetries: 0, delay: 0, backoff: "constant", shouldRetry: predicate })],
        fetch,
      )("https://example.com"),
      response,
    );
    assert.strictEqual(fetch.mock.callCount(), 1);
    assert.strictEqual(predicate.mock.callCount(), 0);
    assert.strictEqual(response.bodyUsed, false);
  });

  void it("backs off exponentially by default", async (context) => {
    context.mock.timers.enable({ apis: ["setTimeout"] });
    const fetch = context.mock.fn(async () => {
      return new Response(null, { status: 503 });
    });
    const response = HttpClient.make(
      [Retry.make({ maxRetries: 2, delay: 100 })],
      fetch,
    )("https://example.com");

    await advanceTimersByTime(context.mock.timers, 100, 10);
    assert.strictEqual(fetch.mock.callCount(), 2);
    await advanceTimersByTime(context.mock.timers, 199, 10);
    assert.strictEqual(fetch.mock.callCount(), 2);
    await advanceTimersByTime(context.mock.timers, 1, 10);
    assert.strictEqual((await response).status, 503);
    assert.strictEqual(fetch.mock.callCount(), 3);
  });

  void it("retries only idempotent methods unless configured otherwise", async (context) => {
    const fetch = context.mock.fn(async () => {
      return new Response(null, { status: 503 });
    });

    await HttpClient.make([Retry.make({ maxRetries: 1, delay: 0 })], fetch)("https://example.com", {
      method: "POST",
    });
    assert.strictEqual(fetch.mock.callCount(), 1);

    await HttpClient.make([Retry.make({ maxRetries: 1, delay: 0, methods: "*" })], fetch)(
      "https://example.com",
      { method: "post" },
    );
    assert.strictEqual(fetch.mock.callCount(), 3);
  });

  void it("stops waiting as soon as the request is aborted", async (context) => {
    const controller = new AbortController();
    const reason = new DOMException("stop", "AbortError");
    const fetch = context.mock.fn(async () => {
      return new Response(null, { status: 503 });
    });
    const response = HttpClient.make([Retry.make({ delay: 60_000 })], fetch)(
      "https://example.com",
      { signal: controller.signal },
    );
    setImmediate(() => {
      return controller.abort(reason);
    });

    await assert.rejects(response, (error: unknown) => {
      return HttpError.is(error, "aborted") && error.cause.originalError === reason;
    });
    assert.strictEqual(fetch.mock.callCount(), 1);
  });

  void it("waits for Retry-After and returns responses that ask for longer than the cap", async (context) => {
    context.mock.timers.enable({ apis: ["setTimeout"] });
    const limited = (seconds: string) => {
      return new Response(null, { status: 429, headers: { "Retry-After": seconds } });
    };
    const fetch = context.mock.fn(async () => {
      return new Response("ok");
    });
    fetch.mock.mockImplementationOnce(async () => {
      return limited("2");
    });
    const response = HttpClient.make([Retry.make({ delay: 1 })], fetch)("https://example.com");

    await advanceTimersByTime(context.mock.timers, 1999, 10);
    assert.strictEqual(fetch.mock.callCount(), 1);
    await advanceTimersByTime(context.mock.timers, 1, 10);
    assert.strictEqual((await response).status, 200);
    assert.strictEqual(Retry.attempts(await response), 2);

    const tooLong = context.mock.fn(async () => {
      return limited("120");
    });
    const final = await HttpClient.make(
      [Retry.make({ maxRetryAfter: 60_000 })],
      tooLong,
    )("https://example.com");
    assert.strictEqual(final.status, 429);
    assert.strictEqual(tooLong.mock.callCount(), 1);
  });

  void it("does not retry requests that Fetch rejects as invalid", async (context) => {
    const fetch = context.mock.fn(async () => {
      throw new TypeError("Failed to parse URL");
    });

    await assert.rejects(
      HttpClient.make([Retry.make({ maxRetries: 3, delay: 0 })], fetch)("not a url"),
      (error: unknown) => {
        return HttpError.is(error, "invalidRequest");
      },
    );
    assert.strictEqual(fetch.mock.callCount(), 1);
  });

  void it("exports the default predicate for extension", () => {
    assert.strictEqual(Retry.defaultShouldRetry(new Response(null, { status: 503 }), 1), true);
    assert.strictEqual(Retry.defaultShouldRetry(new Response(null, { status: 429 }), 1), true);
    assert.strictEqual(Retry.defaultShouldRetry(new Response(null, { status: 404 }), 1), false);
    assert.strictEqual(Retry.defaultShouldRetry(new DOMException("stop", "AbortError"), 1), false);
  });

  void it("retries per-attempt timeouts but not once the caller's signal has aborted", async (context) => {
    const untilAborted: HttpClient.Type = async (_input, init) => {
      await new Promise((resolve) => {
        return init?.signal?.addEventListener("abort", resolve);
      });
      throw init?.signal?.reason;
    };
    const fetch = context.mock.fn<HttpClient.Type>(async () => {
      return new Response("ok");
    });
    fetch.mock.mockImplementationOnce(untilAborted, 0);

    const response = await HttpClient.make(
      [Retry.make({ delay: 0 }), Timeout.make(5)],
      fetch,
    )("https://example.com");
    assert.strictEqual(await response.text(), "ok");
    assert.strictEqual(fetch.mock.callCount(), 2);

    const caller = context.mock.fn(untilAborted);
    await assert.rejects(
      HttpClient.make([Retry.make({ delay: 0 })], caller)("https://example.com", {
        signal: AbortSignal.timeout(5),
      }),
      (error: unknown) => {
        return HttpError.is(error, "timeout");
      },
    );
    assert.strictEqual(caller.mock.callCount(), 1);
  });

  void it("rebuilds the HttpError cause with the attempts made", async (context) => {
    const fetch = context.mock.fn(async () => {
      throw new TypeError("offline");
    });

    await assert.rejects(
      HttpClient.make([Retry.make({ maxRetries: 2, delay: 0 })], fetch)("https://example.com"),
      (error: unknown) => {
        return HttpError.is(error, "network") && error.cause.attempts === 3;
      },
    );
  });

  void it("does not retry requests whose body is a stream", async (context) => {
    const fetch = context.mock.fn(async () => {
      return new Response(null, { status: 503 });
    });
    const body = new ReadableStream({
      start(controller) {
        controller.close();
      },
    });

    const response = await HttpClient.make([Retry.make({ delay: 0, methods: "*" })], fetch)(
      "https://example.com",
      { method: "PUT", body, duplex: "half" } as RequestInit,
    );

    assert.strictEqual(response.status, 503);
    assert.strictEqual(fetch.mock.callCount(), 1);
  });

  void it("randomizes backoff delays by the jitter fraction", async (context) => {
    context.mock.method(Math, "random", () => {
      return 0.5;
    });
    const delays: number[] = [];
    const fetch = context.mock.fn(async () => {
      return new Response(null, { status: 503 });
    });

    await HttpClient.make(
      [
        Retry.make({
          maxRetries: 2,
          delay: 2,
          jitter: 1,
          onRetry: ({ delay }) => {
            delays.push(delay);
          },
        }),
      ],
      fetch,
    )("https://example.com");

    assert.deepStrictEqual(delays, [1, 2]);
    assert.throws(() => {
      return Retry.make({ jitter: 1.5 });
    }, RangeError);
  });
});
