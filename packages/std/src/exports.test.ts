import assert from "node:assert/strict";
import { it } from "node:test";
import * as DomModule from "./dom/index.ts";
import * as EnvModule from "./env/index.ts";
import * as ErrorsModule from "./errors/index.ts";
import * as InvariantModule from "./invariant/index.ts";
import * as NumbersModule from "./numbers/index.ts";
import * as ObjectsModule from "./objects/index.ts";
import * as PredicateModule from "./predicate/index.ts";
import * as PromisesModule from "./promises/index.ts";
import * as TypesModule from "./types/index.ts";

void it("exposes the expected runtime exports from each entry point", () => {
  assert.deepEqual(Object.keys(DomModule), ["Dom"]);
  assert.deepEqual(Object.keys(EnvModule), ["Env", "Runtime"]);
  assert.deepEqual(Object.keys(ErrorsModule), ["Errors"]);
  assert.deepEqual(Object.keys(InvariantModule), ["invariant"]);
  assert.deepEqual(Object.keys(NumbersModule), ["Numbers"]);
  assert.deepEqual(Object.keys(ObjectsModule), ["Objects"]);
  assert.deepEqual(Object.keys(PredicateModule), ["Predicate"]);
  assert.deepEqual(Object.keys(PromisesModule), ["Promises"]);
  assert.deepEqual(Object.keys(TypesModule), []);
});
