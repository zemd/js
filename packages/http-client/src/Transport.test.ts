/**
 * Tests for transport failure classification and request metadata.
 *
 * @module Transport.test
 */

import { getRejection } from "@zemd/testing";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  Body,
  HttpClient,
  HttpError,
  RequestTransformer,
  Retry,
  Transport,
  UrlTransformer,
} from "./index.ts";

const offline: HttpClient.Type = async () => {
  throw new TypeError("fetch failed");
};

const kindOf = async (client: HttpClient.Type, url = "https://example.com"): Promise<string> => {
  const error = await getRejection(Transport.make(client)(url));
  assert.ok(HttpError.is(error));
  return error.cause.kind;
};

void describe("Transport.make", () => {
  void it("tells network failures, invalid requests, cancellations, and bugs apart", async () => {
    assert.strictEqual(await kindOf(offline), "network");
    assert.strictEqual(await kindOf(offline, "not a url"), "invalidRequest");
    assert.strictEqual(
      await kindOf(async () => {
        throw new DOMException("Cancelled", "AbortError");
      }),
      "aborted",
    );
    assert.strictEqual(
      await kindOf(async () => {
        throw new DOMException("Too slow", "TimeoutError");
      }),
      "timeout",
    );
    assert.strictEqual(
      await kindOf(
        HttpClient.make([
          () => {
            throw new RangeError("bug");
          },
        ]),
      ),
      "unexpected",
    );
  });

  void it("retains the original failure and redacts credentials in the message", async () => {
    const failure = new TypeError("offline");
    const url = "https://user:pass@example.com/items?access_token=secret&page=2";
    const error = await getRejection(
      Transport.make(async () => {
        throw failure;
      })(url, { method: "DELETE" }),
    );

    assert.ok(HttpError.is(error, "network"));
    assert.strictEqual(error.cause.originalError, failure);
    assert.deepStrictEqual(error.cause.request, { url, method: "DELETE" });
    assert.doesNotMatch(error.message, /secret|pass/);
    assert.match(error.message, /DELETE .*page=2/);
  });

  void it("passes errors that already carry an HttpError cause through unchanged", async () => {
    const error = new Error("Rate limited", { cause: HttpError.make({ kind: "status" }) });
    const client = Transport.make(async () => {
      throw error;
    });

    assert.strictEqual(await getRejection(client("https://example.com")), error);
  });

  void it("lets an inner wrapper record the request sent after every transformer", async () => {
    const api = Transport.make(
      HttpClient.make(
        [UrlTransformer.baseUrl("https://example.com"), RequestTransformer.setMethod("POST")],
        Transport.make(async () => {
          return new Response("not json");
        }),
      ),
    );
    const error = await getRejection(api("/users").then(Body.json()));

    assert.ok(HttpError.is(error, "parse"));
    assert.deepStrictEqual(error.cause.request, {
      url: "https://example.com/users",
      method: "POST",
    });
    assert.match(error.message, /POST https:\/\/example.com\/users/);
  });

  void it("reports attempts made by Retry for the final failure", async (context) => {
    const failure = new TypeError("offline");
    const fetch = context.mock.fn<HttpClient.Type>(async () => {
      throw failure;
    });
    const error = await getRejection(
      Transport.make(HttpClient.make([Retry.make({ maxRetries: 2, delay: 0 })], fetch))(
        "https://example.com",
      ),
    );

    assert.ok(HttpError.is(error, "network"));
    assert.strictEqual(error.cause.originalError, failure);
    assert.strictEqual(error.cause.attempts, 3);
    assert.strictEqual(fetch.mock.callCount(), 3);
  });
});
