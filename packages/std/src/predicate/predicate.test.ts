import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as Predicate from "./Predicate.ts";

void describe("Predicate", () => {
  void it("distinguishes empty strings from whitespace without changing the input", () => {
    const values = ["", " ", "\t\n", "\u00a0", " text "];
    assert.deepEqual(values.filter(Predicate.isNonEmptyString), values.slice(1));
    assert.deepEqual(values.filter(Predicate.isNonBlankString), [" text "]);
  });

  void it("distinguishes undefined from null and preserves other falsy values", () => {
    const values = [undefined, null, false, 0, "", "text"];
    assert.deepEqual(values.filter(Predicate.isDefined), [null, false, 0, "", "text"]);
    assert.deepEqual(values.filter(Predicate.isNotNullable), [false, 0, "", "text"]);
    assert.deepEqual(values.filter(Predicate.isString), ["", "text"]);
  });

  void it("combines reusable checks and passes each one the original value", () => {
    const isLocal = Predicate.or(
      (value: string) => {
        return value === "localhost";
      },
      (value) => {
        return value.endsWith(".local");
      },
    );
    const isRemote = Predicate.and(Predicate.isNonBlankString, Predicate.not(isLocal));
    const hosts = [" ", "localhost", "db.local", "db.example"];
    assert.deepEqual(hosts.filter(isLocal), ["localhost", "db.local"]);
    assert.deepEqual(hosts.filter(isRemote), ["db.example"]);
  });

  void it("short-circuits from left to right", () => {
    const unreachable = (): never => {
      throw new Error("unexpected check");
    };
    const present = Predicate.isNonEmptyString;
    const nonBlank = Predicate.isNonBlankString;
    assert.equal(Predicate.and(present, unreachable)(""), false);
    assert.equal(Predicate.or(present, unreachable)("x"), true);
    assert.equal(Predicate.every(present, nonBlank, unreachable)(" "), false);
    assert.equal(Predicate.some(nonBlank, present, unreachable)(" "), true);
    assert.equal(Predicate.every(present, nonBlank)("x"), true);
    assert.equal(Predicate.some(present, nonBlank)(""), false);
  });

  void it("uses the same empty-input rules as Array.every and Array.some", () => {
    assert.equal(Predicate.every()(0), true);
    assert.equal(Predicate.some()(0), false);
  });
});
