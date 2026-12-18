/**
 * Tests for status matching and binding handlers to clients.
 *
 * @module response/ResponseHandler.test
 */

import * as Testing from "@zemd/testing";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  Body,
  HttpClient,
  HttpError,
  RequestTransformer,
  ResponseHandler,
  UrlTransformer,
} from "../index.ts";

/** Decoders may return synchronously, so accept any result. */
const getRejection = async (result: unknown): Promise<unknown> => {
  return Testing.getRejection(Promise.resolve(result));
};

const respond = (response: Response): HttpClient.Type => {
  return async () => {
    return response;
  };
};

void describe("ResponseHandler.match", () => {
  const handler = ResponseHandler.match({
    200: Body.json<{ name: string }>(),
    404: Body.empty(),
    "4xx": Body.text(),
    default: Body.raw(),
  });

  void it("prefers exact statuses over classes, and classes over default", async () => {
    assert.deepStrictEqual(await handler(Response.json({ name: "Ada" })), {
      status: 200,
      data: { name: "Ada" },
    });
    assert.deepStrictEqual(await handler(new Response("gone", { status: 404 })), {
      status: 404,
      data: undefined,
    });
    assert.deepStrictEqual(await handler(new Response("denied", { status: 403 })), {
      status: 403,
      data: "denied",
    });
    const response = new Response("created", { status: 201 });
    assert.deepStrictEqual(await handler(response), { status: 201, data: response });
  });

  void it("rejects unmatched statuses with the JSON error body and an unread response", async () => {
    const body = { title: "Invalid input" };
    const response = new Response(JSON.stringify(body), {
      status: 422,
      statusText: "Unprocessable Content",
      headers: { "Content-Type": "application/problem+json", "X-Request-Id": "trace-123" },
    });
    const error = await getRejection(ResponseHandler.match({ 200: Body.json() })(response));

    assert.ok(HttpError.is(error, "status"));
    assert.strictEqual(error.cause.status, 422);
    assert.strictEqual(error.cause.headers?.["x-request-id"], "trace-123");
    assert.deepStrictEqual(error.cause.body, body);
    assert.strictEqual(error.cause.rawBody, JSON.stringify(body));
    assert.strictEqual(error.cause.response, response);
    assert.deepStrictEqual(await response.json(), body);
    assert.match(error.message, /422 Unprocessable Content/);
  });

  void it("keeps text, malformed JSON, and unreadable error bodies without masking the status", async () => {
    const html = await getRejection(
      ResponseHandler.match({})(
        new Response("<html>Bad gateway</html>", {
          status: 502,
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );
    assert.ok(HttpError.is(html, "status"));
    assert.strictEqual(html.cause.body, "<html>Bad gateway</html>");
    assert.strictEqual(html.cause.bodyError, undefined);

    const malformed = await getRejection(
      ResponseHandler.match({})(
        new Response("{invalid", { status: 500, headers: { "Content-Type": "application/json" } }),
      ),
    );
    assert.ok(HttpError.is(malformed, "status"));
    assert.strictEqual(malformed.cause.body, "{invalid");
    assert.ok(malformed.cause.bodyError instanceof SyntaxError);

    const failure = new Error("stream disconnected");
    const stream = new ReadableStream({
      start(controller) {
        controller.error(failure);
      },
    });
    const unreadable = await getRejection(
      ResponseHandler.match({})(new Response(stream, { status: 503 })),
    );
    assert.ok(HttpError.is(unreadable, "status"));
    assert.strictEqual(unreadable.cause.status, 503);
    assert.strictEqual(unreadable.cause.bodyError, failure);
  });

  void it("limits the captured error body to maxBytes", async () => {
    const error = await getRejection(
      ResponseHandler.match({}, { maxBytes: 10 })(new Response("x".repeat(100), { status: 500 })),
    );
    assert.ok(HttpError.is(error, "status"));
    assert.strictEqual(error.cause.rawBody, "x".repeat(10));
    assert.strictEqual(error.cause.bodyTruncated, true);
  });

  void it("reports custom decoder failures as parse errors and keeps HttpErrors unchanged", async () => {
    const failure = new Error("bad format");
    const custom = await getRejection(
      ResponseHandler.match({
        200: () => {
          throw failure;
        },
      })(new Response("x")),
    );
    assert.ok(HttpError.is(custom, "parse"));
    assert.strictEqual(custom.cause.originalError, failure);

    const own = new Error("domain", { cause: HttpError.make({ kind: "validation" }) });
    const rethrown = await getRejection(
      ResponseHandler.match({
        200: async () => {
          throw own;
        },
      })(new Response("x")),
    );
    assert.strictEqual(rethrown, own);
  });
});

void describe("ResponseHandler.bind", () => {
  void it("sends QUERY content through a composed client and decodes the response", async (context) => {
    const users = [{ name: "Ada" }];
    const implementation = context.mock.fn<HttpClient.Type>(async () => {
      return Response.json(users);
    });
    const api = HttpClient.make([UrlTransformer.baseUrl("https://example.com")], implementation);
    const query = HttpClient.make(
      [
        RequestTransformer.setMethod("QUERY"),
        RequestTransformer.jsonContentType(),
        RequestTransformer.setBody('{"name":"Ada"}'),
      ],
      api,
    );

    const result = await ResponseHandler.bind(
      query,
      ResponseHandler.match({ 200: Body.json<typeof users>() }),
    )("/users");

    assert.deepStrictEqual(result, { status: 200, data: users });
    const request = new Request(
      ...((implementation.mock.calls[0]?.arguments ?? [
        "about:blank",
        undefined,
      ]) as HttpClient.Params),
    );
    assert.strictEqual(request.method, "QUERY");
    assert.strictEqual(request.headers.get("Content-Type"), "application/json");
    assert.strictEqual(await request.text(), '{"name":"Ada"}');
  });

  void it("classifies transport failures and names the request in response errors", async () => {
    const offline = ResponseHandler.bind(async () => {
      throw new TypeError("offline");
    }, ResponseHandler.match({}));
    assert.ok(HttpError.is(await getRejection(offline("https://example.com")), "network"));

    const missing = ResponseHandler.bind(
      respond(new Response("nope", { status: 500 })),
      ResponseHandler.match({ 200: Body.json() }),
    );
    const error = await getRejection(
      missing("https://example.com/users?token=secret", { method: "DELETE" }),
    );
    assert.ok(HttpError.is(error, "status"));
    assert.deepStrictEqual(error.cause.request, {
      url: "https://example.com/users?token=secret",
      method: "DELETE",
    });
    assert.match(error.message, /DELETE https:\/\/example.com\/users\?token=%5BREDACTED%5D/);
  });

  void it("isolates request metadata between concurrent calls", async () => {
    const get = ResponseHandler.bind(
      HttpClient.make([UrlTransformer.baseUrl("https://example.com")], async () => {
        await Promise.resolve();
        return new Response("failure", { status: 500 });
      }),
      ResponseHandler.match({}),
    );
    const errors = await Promise.all([
      getRejection(get("/first", { method: "POST" })),
      getRejection(get("/second", { method: "PUT" })),
    ]);

    assert.deepStrictEqual(
      errors.map((error) => {
        assert.ok(HttpError.is(error));
        return error.cause.method;
      }),
      ["POST", "PUT"],
    );
  });
});
