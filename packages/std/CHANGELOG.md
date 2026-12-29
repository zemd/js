# @zemd/std-modules

## 1.0.0

### Major Changes

- Most subpaths now export named namespaces. For example, use
  `import { Env } from "@zemd/std-modules/env"` and call `Env.required("HOST")` in
  place of `envRequired("HOST")`. Use `Errors.make`, `Errors.Http.notFound` and
  `Errors.CauseObject` for errors. Keep importing `invariant` and utility types
  such as `ValueOf` directly from their respective subpaths.

  Import `{ Dom }` from `@zemd/std-modules/dom`. Use `Dom.isText` and `Dom.getCommentNode`
  for checks and lookups. The grouped helpers include `Dom.Caret.moveToNode`,
  `Dom.Selection.isBold`, `Dom.Iterate.elementsWithTagName`, `Dom.TreeWalker.forRange`
  and `Dom.Experimental.cloneTree`. The README maps each previous name to its new location.
  Use the new `Dom.Fragment.toString(fragment)` to serialize HTML without moving the original nodes.

  The `math` subpath moved to `numbers`. Use
  `import { Numbers } from "@zemd/std-modules/numbers"` and call `Numbers.clamp(x, 0, 1)`.

  Select environment readers through the `workerd`, `fastly`, `deno`, `bun`, `edge-light`
  and `node` conditions. Workers read text bindings without Node compatibility.

  Import `Predicate` from `@zemd/std-modules/predicate` to combine checks with
  `and`, `or`, `not`, `every` and `some`. All required environment readers accept
  an optional predicate after parsing. Use `Env.required("HOST", Predicate.isNonBlankString)`
  to reject empty or whitespace-only values.

  The user-agent table is now private. Replace `knownUserAgents[runtime]` with
  `Runtime.getUserAgentPrefix(runtime)` and use `Runtime.fromUserAgent()` for detection.
  Use `Runtime.Type` for the runtime key type.

  Use portable error cause types for signals, byte streams and HTTP messages. Custom
  cause fields have type `unknown`, and `code` accepts a string or number.

### Patch Changes

- Update dependencies and build tooling.

## 0.1.3

### Patch Changes

- Update dependencies

## 0.1.2

### Patch Changes

- Require npm provenance metadata for published artifacts.

## 0.1.1

### Patch Changes

- Prevent prototype pollution by omitting `__proto__`, `constructor`, and `prototype` keys during deep object merges.

## 0.1.0

### Minor Changes

- Stop `objects.get()` and `objects.merge()` from reaching into the prototype chain.

  - `get()` now traverses own properties only and returns `null` as soon as a segment is not an
    own property. A path such as `constructor.prototype` previously returned the built-in
    object itself, which is a ready-made gadget for a prototype pollution chain.
  - `merge()` now skips an own `__proto__` key instead of assigning it. Assigning it replaced
    the prototype of the returned object with an attacker controlled value, so every lookup
    made on the result could be redirected. Inherited enumerable properties of an input are no
    longer copied either.

  Both are behavioural changes for code that relied on reading inherited properties, for
  example `get(obj, "someMap.size")` or `merge(classInstance)`.

### Patch Changes

- Fix two range functions returning values outside their documented range:

  - `pingPong()` returned negative results for negative inputs, because the remainder operator
    keeps the sign of the dividend. `pingPong(-1, 2)` returned `-1` instead of `1`.
  - `wrap()` returned `Infinity` for finite inputs whose magnitude approached
    `Number.MAX_VALUE`, because reducing by a floored quotient overflows. It now reduces with
    the remainder operator, which cannot overflow, and returns the value unchanged when the
    range is wider than the double range.

## 0.0.4

### Patch Changes

- d622eb7: math: add gcd function, refactoring math module

## 0.0.3

### Patch Changes

- 0aee6e4: add std math extentions

## 0.0.2

### Patch Changes

- 8aaed9c: Add promises module
- 8aaed9c: Add http error builders
- 8aaed9c: Add Objects.get function

## 0.0.1

### Patch Changes

- 967b45a: initial version
