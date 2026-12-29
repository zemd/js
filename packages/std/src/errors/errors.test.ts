import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as Errors from "./Errors.ts";

void describe("Errors", () => {
  void describe("isCauseObject", () => {
    void it("should return true for plain objects", () => {
      assert.strictEqual(Errors.isCauseObject({}), true);
      assert.strictEqual(Errors.isCauseObject({ name: "test" }), true);
      assert.strictEqual(Errors.isCauseObject({ status: 404 }), true);
    });

    void it("should return false for non-objects", () => {
      assert.strictEqual(Errors.isCauseObject(null), false);
      assert.strictEqual(Errors.isCauseObject(undefined), false);
      assert.strictEqual(Errors.isCauseObject("string"), false);
      assert.strictEqual(Errors.isCauseObject(123), false);
      assert.strictEqual(Errors.isCauseObject([]), false);
    });
  });

  void describe("isRoot", () => {
    void it("should return true for Error with cause object", () => {
      const err = new Error("test", { cause: { name: "cause" } });
      assert.strictEqual(Errors.isRoot(err), true);
    });

    void it("should return false for Error without cause", () => {
      assert.strictEqual(Errors.isRoot(new Error("test")), false);
    });

    void it("should return false for non-Error values", () => {
      assert.strictEqual(Errors.isRoot({}), false);
      assert.strictEqual(Errors.isRoot(null), false);
      assert.strictEqual(Errors.isRoot("error"), false);
    });
  });

  void describe("asCause", () => {
    void it("should return Error instance as is", () => {
      const err = new Error("test");
      assert.strictEqual(Errors.asCause(err), err);
    });

    void it("should return error cause object as is", () => {
      const cause = { name: "test" };
      assert.strictEqual(Errors.asCause(cause), cause);
    });

    void it("should create new Error for other values", () => {
      assert.ok(Errors.asCause("message") instanceof Error);
      assert.strictEqual((Errors.asCause("message") as Error).message, "message");

      assert.strictEqual((Errors.asCause(null) as Error).message, "Unknown error");
      assert.strictEqual((Errors.asCause(undefined) as Error).message, "Unknown error");
    });
  });

  void describe("error creators", () => {
    void describe("make", () => {
      void it("should create Error with message", () => {
        const err = Errors.make("test message");
        assert.ok(err instanceof Error);
        assert.strictEqual(err.message, "test message");
      });

      void it("should create Error with cause", () => {
        const cause = { name: "cause" };
        const err = Errors.make("test message", cause);
        assert.ok(err instanceof Error);
        assert.strictEqual(err.cause, cause);
      });
    });

    void describe("typeError", () => {
      void it("should create TypeError with message", () => {
        const err = Errors.typeError("test message");
        assert.ok(err instanceof TypeError);
        assert.strictEqual(err.message, "test message");
      });

      void it("should create TypeError with cause", () => {
        const cause = { name: "cause" };
        const err = Errors.typeError("test message", cause);
        assert.ok(err instanceof TypeError);
        assert.strictEqual(err.cause, cause);
      });
    });

    void describe("syntaxError", () => {
      void it("should create SyntaxError with message", () => {
        const err = Errors.syntaxError("test message");
        assert.ok(err instanceof SyntaxError);
        assert.strictEqual(err.message, "test message");
      });

      void it("should create SyntaxError with cause", () => {
        const cause = { name: "cause", code: "ERR_TEST" };
        const err = Errors.syntaxError("test message", cause);
        assert.ok(err instanceof SyntaxError);
        assert.strictEqual(err.cause, cause);
      });
    });
  });

  void it("keeps typed codes and custom diagnostics on the original cause", () => {
    const trace = Symbol("trace");
    for (const code of ["MISSING", 404]) {
      const cause: Errors.CauseObject = { code, requestId: "r1", [trace]: ["a", "b"] };
      const err = Errors.make("request failed", cause);
      assert.ok(Errors.isRoot(err));
      assert.equal(err.cause, cause);
      assert.equal(err.cause.code, code);
      assert.equal(err.cause["requestId"], "r1");
      assert.deepEqual(err.cause[trace], ["a", "b"]);
    }
  });

  void it("accepts web responses, HTTP messages and byte streams", () => {
    const response = new Response("OK");
    const cause = { response, stdout: new Uint8Array([0]) };
    assert.equal(Errors.typeError("failed", cause).cause, cause);
    const message = { statusCode: 404, headers: { "content-type": "text/plain" } };
    const err = Errors.rangeError("failed", { response: message });
    assert.ok(err instanceof RangeError && Errors.isRoot(err));
    assert.equal(err.cause.response, message);
  });

  void it("preserves an existing Error as the cause", () => {
    const original = new Error("original");
    assert.equal(Errors.make("outer", original).cause, original);
  });

  void it("uses the HTTP factory status while retaining custom fields", () => {
    const err = Errors.Http.notFound({ code: "MISSING", path: "/foo", status: 200 });
    assert.equal(err.message, "Not Found");
    assert.deepEqual(err.cause, { code: "MISSING", path: "/foo", status: 404 });
    assert.deepEqual(Errors.Http.serviceUnavailable().cause, { status: 503 });
    assert.deepEqual(Errors.Http.httpVersionNotSupported().cause, { status: 505 });
  });
});
