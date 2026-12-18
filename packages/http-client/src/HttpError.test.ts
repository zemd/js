/**
 * Unit tests for native errors with branded failure causes.
 *
 * @module HttpError.test
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as HttpError from "./HttpError.ts";

const request = { url: "https://example.com/users", method: "POST" };

void describe("HttpError.make", () => {
  void it("creates a branded plain failure for a native Error's cause", () => {
    const original = new TypeError("connection failed");
    const error = new Error("Request failed", {
      cause: HttpError.make({ kind: "network", request, originalError: original }),
    });

    assert.ok(HttpError.is(error, "network"));
    assert.strictEqual(Object.getPrototypeOf(error), Error.prototype);
    assert.strictEqual(Object.getPrototypeOf(error.cause), Object.prototype);
    assert.strictEqual(error.cause.kind, "network");
    assert.strictEqual(
      Object.getOwnPropertyDescriptor(error.cause, HttpError.Brand)?.enumerable,
      false,
    );
    assert.strictEqual(error.cause.originalError, original);
    assert.deepStrictEqual(error.cause.request, request);
    assert.strictEqual(error.cause.status, undefined);
  });

  void it("snapshots response metadata while preserving the original unread response", async () => {
    const response = new Response("failure", {
      status: 503,
      statusText: "Unavailable",
      headers: { "X-Request-Id": "trace-1" },
    });
    Object.defineProperty(response, "url", { value: "https://example.com/redirected" });
    const failure = HttpError.make({ kind: "status", request, response });
    response.headers.set("X-Request-Id", "changed");

    assert.strictEqual(failure.url, "https://example.com/redirected");
    assert.strictEqual(failure.request?.url, request.url);
    assert.strictEqual(failure.method, "POST");
    assert.strictEqual(failure.status, 503);
    assert.strictEqual(failure.statusText, "Unavailable");
    assert.strictEqual(failure.contentType, "text/plain;charset=UTF-8");
    assert.strictEqual(failure.headers?.["x-request-id"], "trace-1");
    assert.strictEqual(failure.response, response);
    assert.strictEqual(await response.text(), "failure");
  });
});

void describe("HttpError.is", () => {
  void it("recognizes failures branded by another copy of the package", () => {
    const cause = Object.defineProperty(
      { kind: "timeout" },
      Symbol.for("@zemd/http-client/HttpError"),
      {
        value: true,
      },
    );
    assert.ok(HttpError.is(new Error("failure", { cause }), "timeout"));
    assert.strictEqual(HttpError.is(new Error("failure", { cause }), "network"), false);
  });

  void it("rejects unbranded causes, unknown kinds, and non-errors", () => {
    const failure = HttpError.make({ kind: "status", request });
    for (const value of [
      undefined,
      "failure",
      failure,
      { cause: failure },
      new Error("unrelated", { cause: { kind: "status", request } }),
      new Error("wrong kind", { cause: { ...failure, [HttpError.Brand]: true, kind: "other" } }),
    ]) {
      assert.strictEqual(HttpError.is(value), false);
    }
  });
});
