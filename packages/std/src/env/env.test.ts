import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import * as Predicate from "../predicate/Predicate.ts";
import * as Env from "./Env.ts";
import * as Bindings from "./runtime/Bindings.ts";

const key = "ZEMD_STD_ENV_TEST";

void describe("Env", () => {
  const previous = process.env[key];

  afterEach(() => {
    if (previous === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = previous;
    }
  });

  void it("reads at call time and distinguishes an empty string from an absent key", () => {
    delete process.env[key];
    assert.equal(Env.optional(key), undefined);
    assert.throws(() => {
      Env.required(key);
    }, /ZEMD_STD_ENV_TEST.*required/);
    process.env[key] = "";
    assert.equal(Env.required(key), "");
    process.env[key] = "   ";
    assert.equal(Env.optional(key), "   ");
  });

  void it("checks required strings only when requested and preserves the original text", () => {
    process.env[key] = "";
    assert.throws(() => {
      Env.required(key, Predicate.isNonEmptyString);
    }, TypeError);
    process.env[key] = "   ";
    assert.equal(Env.required(key, Predicate.isNonEmptyString), "   ");
    assert.throws(() => {
      Env.required(key, Predicate.isNonBlankString);
    }, TypeError);
    const valid = Predicate.and(Predicate.isNonBlankString, (value) => {
      return value.length >= 8;
    });
    process.env[key] = "secret";
    assert.throws(
      () => {
        Env.required(key, valid);
      },
      { name: "TypeError", message: `Environment variable "${key}" failed validation` },
    );
    process.env[key] = " secret ";
    assert.equal(Env.required(key, valid), " secret ");
  });

  void it("runs predicates on parsed values including zero, false and null", () => {
    process.env[key] = "0";
    assert.equal(Env.intRequired(key, Number.isInteger), 0);
    const disabled = Env.boolRequired(key, (value) => {
      return value === false;
    });
    assert.equal(disabled, false);
    process.env[key] = "null";
    assert.throws(() => {
      Env.jsonRequired(key, Predicate.isNotNullable);
    }, /failed validation/);
    process.env[key] = '["text"]';
    assert.throws(() => {
      Env.jsonRequired(key, Predicate.isNonEmptyString);
    }, /failed validation/);
    process.env[key] = '{"ok":true}';
    const parsed = Env.jsonRequired<{ ok: boolean }>(key, (value) => {
      return value.ok;
    });
    assert.deepEqual(parsed, { ok: true });
    process.env[key] = "https://example.com";
    const url = Env.urlRequired(key, (value) => {
      return value.protocol === "https:";
    });
    assert.equal(url.host, "example.com");
  });

  void it("applies extra checks after port, pattern and literal constraints", () => {
    const reject = (): boolean => {
      return false;
    };
    process.env[key] = "8080";
    assert.throws(() => {
      Env.portRequired(key, reject);
    }, /failed validation/);
    assert.throws(() => {
      Env.regexRequired(key, /^\d+$/, reject);
    }, /failed validation/);
    assert.throws(() => {
      Env.oneOfRequired(key, ["8080", "8443"], reject);
    }, /failed validation/);
  });

  void it("skips predicates for absent keys and failed built-in checks", () => {
    const unreachable = (): never => {
      throw new Error("unexpected check");
    };
    delete process.env[key];
    assert.throws(() => {
      Env.required(key, unreachable);
    }, /is required/);
    process.env[key] = "80";
    assert.throws(() => {
      Env.portRequired(key, unreachable);
    }, RangeError);
    assert.throws(() => {
      Env.regexRequired(key, /^https:/, unreachable);
    }, SyntaxError);
    assert.throws(() => {
      Env.oneOfRequired(key, ["8080"], unreachable);
    }, RangeError);
    assert.throws(() => {
      Env.urlRequired(key, unreachable);
    }, /valid URL/);
  });

  void it("preserves the parsers' optional and required behavior", () => {
    delete process.env[key];
    for (const read of [
      Env.intOptional,
      Env.boolOptional,
      Env.portOptional,
      Env.urlOptional,
      Env.jsonOptional,
    ]) {
      assert.equal(read(key), undefined);
    }
    for (const read of [
      Env.intRequired,
      Env.boolRequired,
      Env.portRequired,
      Env.urlRequired,
      Env.jsonRequired,
    ]) {
      assert.throws(() => {
        read(key);
      }, /required/);
    }
    assert.equal(Env.regexOptional(key, /x/), undefined);
    assert.equal(Env.oneOfOptional(key, ["x"]), undefined);
    assert.throws(() => {
      Env.regexRequired(key, /x/);
    }, /required/);
    assert.throws(() => {
      Env.oneOfRequired(key, ["x"]);
    }, /required/);
  });

  void it("parses numbers, booleans and ports without discarding falsy values", () => {
    process.env[key] = "0";
    assert.equal(Env.intRequired(key), 0);
    assert.equal(Env.boolRequired(key), false);
    assert.throws(() => {
      Env.portOptional(key);
    }, RangeError);
    process.env[key] = "YES";
    assert.equal(Env.boolRequired(key), true);
    assert.throws(() => {
      Env.intRequired(key);
    }, TypeError);
    process.env[key] = "8080";
    assert.equal(Env.portRequired(key), 8080);
    assert.throws(() => {
      Env.boolRequired(key);
    }, TypeError);
  });

  void it("parses URL and JSON values and preserves the cause of parse failures", () => {
    process.env[key] = "https://example.com/path";
    assert.equal(Env.urlRequired(key).pathname, "/path");
    assert.throws(
      () => {
        Env.jsonOptional(key);
      },
      (err: unknown) => {
        return err instanceof SyntaxError && err.cause instanceof SyntaxError;
      },
    );
    process.env[key] = '{"ok":true}';
    assert.deepEqual(Env.jsonRequired(key), { ok: true });
    assert.throws(
      () => {
        Env.urlOptional(key);
      },
      (err: unknown) => {
        return err instanceof TypeError && err.cause instanceof TypeError;
      },
    );
  });

  void it("validates patterns and literal choices", () => {
    process.env[key] = "local";
    const mode: "local" | "test" = Env.oneOfRequired(key, ["local", "test"]);
    assert.equal(mode, "local");
    assert.equal(Env.regexRequired(key, /^loc/), "local");
    assert.throws(() => {
      Env.regexOptional(key, /^prod/);
    }, SyntaxError);
    assert.throws(() => {
      Env.oneOfOptional(key, ["test"]);
    }, RangeError);
  });

  void it("reads only own text bindings and leaves resource bindings untouched", () => {
    const bindings = { key: "", resource: { secret: "hidden" } };
    assert.equal(Bindings.read(bindings, "key"), "");
    assert.equal(Bindings.read(bindings, "constructor"), undefined);
    assert.equal(Bindings.read(undefined, "key"), undefined);
    assert.throws(
      () => {
        Bindings.read(bindings, "resource");
      },
      {
        name: "TypeError",
        message: 'Environment variable "resource" must be a string',
      },
    );
  });
});
