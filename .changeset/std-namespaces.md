---
"@zemd/std-modules": major
---

Most subpaths now export named namespaces. For example, use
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
