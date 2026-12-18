/**
 * Tests for response body decoders.
 *
 * @module response/Body.test
 */

import * as Testing from "@zemd/testing";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as HttpError from "../HttpError.ts";
import * as Body from "./Body.ts";

import type * as StandardSchema from "../internal/StandardSchema.ts";

/** Decoders may return synchronously, so accept any result. */
const getRejection = async (result: unknown): Promise<unknown> => {
  return Testing.getRejection(Promise.resolve(result));
};

const failingStream = (failure: Error): ReadableStream => {
  return new ReadableStream({
    start(controller) {
      controller.error(failure);
    },
  });
};

const positive: StandardSchema.Type<unknown, number> = {
  "~standard": {
    version: 1,
    vendor: "test",
    validate: (value) => {
      return typeof value === "number" && value > 0
        ? { value }
        : { issues: [{ message: "Expected a positive number", path: ["count"] }] };
    },
  },
};

void describe("Body.json", () => {
  void it("decodes JSON regardless of the declared content type", async () => {
    const response = new Response('{"ok":true}', { headers: { "Content-Type": "text/plain" } });
    assert.deepStrictEqual(await Body.json()(response), { ok: true });
  });

  void it("rejects an unexpected HTML response with a parse error and its text", async () => {
    const html = "<html>Sign in required</html>";
    const response = new Response(html, { headers: { "Content-Type": "text/html" } });
    Object.defineProperty(response, "url", { value: "https://example.com/users" });
    const error = await getRejection(Body.json()(response));

    assert.ok(HttpError.is(error, "parse"));
    assert.strictEqual(error.cause.response, response);
    assert.strictEqual(error.cause.rawBody, html);
    assert.strictEqual(error.cause.contentType, "text/html");
    assert.ok(error.cause.originalError instanceof SyntaxError);
    assert.match(error.message, /json.*https:\/\/example.com\/users.*200.*text\/html/);
    assert.doesNotMatch(error.message, /Sign in required/);
  });

  void it("rejects an empty body", async () => {
    const error = await getRejection(Body.json()(new Response(null, { status: 204 })));
    assert.ok(HttpError.is(error, "parse"));
    assert.strictEqual(error.cause.rawBody, "");
    assert.strictEqual(error.cause.status, 204);
  });

  void it("returns the value a Standard Schema produces", async () => {
    assert.strictEqual(await Body.json(positive)(Response.json(3)), 3);
  });

  void it("rejects schema failures with a validation error listing the issues", async () => {
    const error = await getRejection(Body.json(positive)(Response.json(-1)));

    assert.ok(HttpError.is(error, "validation"));
    assert.strictEqual(error.cause.body, -1);
    assert.strictEqual(error.cause.rawBody, "-1");
    assert.deepStrictEqual(error.cause.issues, [
      { message: "Expected a positive number", path: ["count"] },
    ]);
  });

  void it("reports a throwing schema as a validation error", async () => {
    const failure = new Error("schema bug");
    const throwing: StandardSchema.Type = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: async () => {
          throw failure;
        },
      },
    };
    const error = await getRejection(Body.json(throwing)(Response.json({})));
    assert.ok(HttpError.is(error, "validation"));
    assert.strictEqual(error.cause.originalError, failure);
  });
});

void describe("Body decoders", () => {
  void it("decodes text and bytes", async () => {
    assert.strictEqual(await Body.text()(Response.json({ ok: true })), '{"ok":true}');
    assert.deepStrictEqual(Array.from(await Body.bytes()(new Response("ab"))), [97, 98]);
  });

  void it("discards content with empty and returns the unread response with raw", async () => {
    assert.strictEqual(await Body.empty()(new Response("ignored")), undefined);
    assert.strictEqual(await Body.empty()(new Response(null, { status: 204 })), undefined);
    const response = new Response("raw");
    assert.strictEqual(await Body.raw()(response), response);
    assert.strictEqual(response.bodyUsed, false);
  });

  for (const decoder of [Body.json(), Body.text(), Body.bytes()]) {
    void it("retains body read failures as the cause of a parse error", async () => {
      const failure = new Error("stream disconnected");
      const error = await getRejection(decoder(new Response(failingStream(failure))));
      assert.ok(HttpError.is(error, "parse"));
      assert.strictEqual(error.cause.originalError, failure);
      assert.strictEqual(error.cause.rawBody, undefined);
    });
  }

  void it("reports a cancelled body read with the cancellation kind", async () => {
    const reason = new DOMException("Too slow", "TimeoutError");
    const error = await getRejection(Body.text()(new Response(failingStream(reason))));
    assert.ok(HttpError.is(error, "timeout"));
  });

  void it("rejects bodies larger than maxBytes and keeps the captured prefix", async () => {
    const error = await getRejection(Body.text({ maxBytes: 4 })(new Response("h\u00e9llo world")));

    assert.ok(HttpError.is(error, "parse"));
    assert.strictEqual(error.cause.bodyTruncated, true);
    assert.strictEqual(error.cause.rawBody, "h\u00e9l");
    assert.match(error.message, /exceeds 4 bytes/);
    assert.strictEqual(String(await Body.json({ maxBytes: 100 })(Response.json([1]))), "1");
  });
});

void describe("Body.readText", () => {
  void it("reads at most maxBytes and drops a cut multi-byte character", async () => {
    assert.deepStrictEqual(await Body.readText(new Response("h\u00e9llo"), 2), {
      body: "h",
      truncated: true,
    });
    assert.deepStrictEqual(await Body.readText(new Response("h\u00e9llo"), 100), {
      body: "h\u00e9llo",
      truncated: false,
    });
  });
});
