import { HttpClient, HttpError, Retry } from "@zemd/http-client";
import assert from "node:assert/strict";
import { describe, it, type TestContext } from "node:test";
import { figma } from "./api.ts";
import { figmaToken } from "./utils.ts";

const fetchMock = (context: TestContext) => {
  return context.mock.method(globalThis, "fetch", async () => {
    return Response.json({});
  });
};

void describe("Figma client request boundaries", () => {
  void it("encodes a valid file key and attaches the token only to the Figma origin", async (context) => {
    const mockFetch = fetchMock(context);
    await figma([figmaToken("FIGMA_CANARY")]).v1.files.getFile("file key:1");

    const [input, init] = mockFetch.mock.calls[0]?.arguments ?? [];
    assert.strictEqual(input, "https://api.figma.com/v1/files/file%20key%3A1");
    assert.deepStrictEqual(init?.headers, {
      "content-type": "application/json",
      "x-figma-token": "FIGMA_CANARY",
    });
  });

  void it("replaces an existing Figma token instead of combining them", async (context) => {
    const mockFetch = fetchMock(context);
    await figma([figmaToken("FIGMA_OLD"), figmaToken("FIGMA_NEW")]).v1.files.getFile("key");

    const [, init] = mockFetch.mock.calls[0]?.arguments ?? [];
    assert.strictEqual(new Headers(init?.headers).get("x-figma-token"), "FIGMA_NEW");
  });

  void it("rejects hostile path identifiers before fetch", async (context) => {
    const mockFetch = fetchMock(context);
    const client = figma([figmaToken("FIGMA_CANARY")]);
    for (const fileKey of ["..", "../../me", "%2e%2e/me", "key?x=1", "key#fragment"]) {
      await assert.rejects(client.v1.files.getFile(fileKey), /Invalid URL path segment/);
    }
    assert.strictEqual(mockFetch.mock.callCount(), 0);
  });

  void it("refuses to forward a Figma token to another origin", async (context) => {
    const mockFetch = fetchMock(context);
    await assert.rejects(
      HttpClient.make([figmaToken("FIGMA_CANARY")], mockFetch)("https://attacker.example/resource"),
      (error: unknown) => {
        return (
          HttpError.is(error, "invalidRequest") &&
          /Refusing to send a Figma token/.test(error.message)
        );
      },
    );
    assert.strictEqual(mockFetch.mock.callCount(), 0);
  });

  void it("does not retry a refused Figma token", async (context) => {
    const mockFetch = fetchMock(context);
    const client = HttpClient.make(
      [Retry.make({ delay: 0 }), figmaToken("FIGMA_CANARY")],
      mockFetch,
    );
    await assert.rejects(client("https://attacker.example/resource"), (error: unknown) => {
      return HttpError.is(error, "invalidRequest") && error.cause.attempts === 1;
    });
    assert.strictEqual(mockFetch.mock.callCount(), 0);
  });
});
