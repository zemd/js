/**
 * Tests for request timeouts.
 *
 * @module transformers/Timeout.test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HttpClient, HttpError, Timeout, Transport } from "../index.ts";

const untilAborted: HttpClient.Type = async (_input, init) => {
  return new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener(
      "abort",
      () => {
        return reject(init.signal?.reason);
      },
      { once: true },
    );
  });
};

void describe("Timeout.make", () => {
  void it("rejects with a timeout error that Transport reports as kind timeout", async () => {
    const fetcher = Transport.make(HttpClient.make([Timeout.make(5)], untilAborted));

    await assert.rejects(fetcher("https://example.com"), (error: unknown) => {
      assert.ok(HttpError.is(error));
      assert.strictEqual(error.cause.kind, "timeout");
      return true;
    });
  });

  void it("keeps the caller's abort signal working", async () => {
    const controller = new AbortController();
    const response = HttpClient.make([Timeout.make(60_000)], untilAborted)("https://example.com", {
      signal: controller.signal,
    });
    controller.abort();

    await assert.rejects(response, (error: unknown) => {
      return HttpError.is(error, "aborted");
    });
  });

  void it("rejects invalid durations", () => {
    assert.throws(() => {
      return Timeout.make(-1);
    }, RangeError);
    assert.throws(() => {
      return Timeout.make(Number.NaN);
    }, RangeError);
  });
});
