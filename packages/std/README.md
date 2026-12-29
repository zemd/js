# JavaScript Standard Modules

[![npm](https://img.shields.io/npm/v/@zemd/std-modules?color=0000ff&label=npm&labelColor=000)](https://npmjs.com/package/@zemd/std-modules)

The package offers standalone ECMAScript Modules (ESM) tailored for diverse use cases.​

> [!NOTE]  
> This library is currently in active development. Many aspects are under consideration and may evolve over time.​

## Why Choose This Library?

As projects grow, they often accumulate numerous small package dependencies, leading to what's commonly known as "dependency hell." Conversely, some developers avoid comprehensive yet tightly coupled libraries like Lodash to maintain greater transparency and control over their codebase, facilitating effective tree-shaking.

While the JavaScript ecosystem continues to evolve, there's an enduring need for straightforward solutions. This library aims to consolidate such solutions that are:

- **Versatile Across Platforms and Runtimes**: Designed for seamless integration into various environments,
- **Optimized for Compilation**: Structured to work harmoniously with tree-shaking algorithms, ensuring only necessary code is included without requiring complex analyses,
- **Minimal Dependencies**: Emphasizing a standard (`std`) approach by reducing reliance on external packages
- **Easily Adaptable**: If you find a module beneficial, feel free to copy it directly into your project.

Each module is designed to be bundled effortlessly with its dependencies, if any, allowing you to import them confidently without concerns about dependency issues or additional requirements.

All modules are crafted in TypeScript, and the package includes comprehensive type definitions to enhance your development experience.

## Usage

### Installation

```bash
npm install @zemd/std-modules
```

### Available modules

Starting with 1.0, most subpaths export named namespaces. Import `invariant` and
utility types such as `ValueOf` directly.

```ts
import { Dom } from "@zemd/std-modules/dom";
import { Env, Runtime } from "@zemd/std-modules/env";
import { Errors } from "@zemd/std-modules/errors";
import { invariant } from "@zemd/std-modules/invariant";
import { Numbers } from "@zemd/std-modules/numbers";
import { Objects } from "@zemd/std-modules/objects";
import { Predicate } from "@zemd/std-modules/predicate";
import { Promises } from "@zemd/std-modules/promises";

import type {
  Brand,
  Kebab,
  Prettify,
  RemoveIndexSignature,
  ValueOf,
} from "@zemd/std-modules/types";
```

Use `Dom` in environments that provide a document. The other entry points can be used
without DOM element types or Node.js type declarations.

### Migrating from 0.x

The `math` subpath moved to `numbers`. Import `Numbers` to use the numeric helpers
alongside JavaScript's built-in `Math`.

| Previous usage                 | 1.0 usage                              |
| ------------------------------ | -------------------------------------- |
| `envRequired("HOST")`          | `Env.required("HOST")`                 |
| `envPortOptional("PORT")`      | `Env.portOptional("PORT")`             |
| `getRuntimeKey()`              | `Env.getRuntimeKey()`                  |
| `checkUserAgentEquals(prefix)` | `Runtime.checkUserAgentEquals(prefix)` |
| `Runtime` as a type            | `Runtime.Type`                         |
| `error("failed", cause)`       | `Errors.make("failed", cause)`         |
| `ErrorCauseObject`             | `Errors.CauseObject`                   |
| `httpNotFound()`               | `Errors.Http.notFound()`               |
| `clamp(x, 0, 1)`               | `Numbers.clamp(x, 0, 1)`               |
| `moveCaretToNode(node)`        | `Dom.Caret.moveToNode(node)`           |
| `isSelectionBold()`            | `Dom.Selection.isBold()`               |

### Reference

#### `@zemd/std-modules/objects`

| Name            | Description                                       |
| --------------- | ------------------------------------------------- |
| `Objects.merge` | Deeply merge objects into a new object.           |
| `Objects.get`   | Get a value using a path string or array of keys. |

For prototype-pollution safety, `Objects.merge` omits own properties named `__proto__`, `constructor`,
or `prototype` at every object depth it merges.

#### `@zemd/std-modules/types`

| Name                   | Description                                                      |
| ---------------------- | ---------------------------------------------------------------- |
| `Prettify`             | Flatten an intersection for easier inspection in the editor.     |
| `Kebab`                | Convert a string literal to kebab case.                          |
| `ValueOf`              | Get the union of an object's value types.                        |
| `RemoveIndexSignature` | Keep explicitly declared properties and remove index signatures. |
| `Brand`                | Create a branded type.                                           |

#### `@zemd/std-modules/env`

```ts
import { Env, Runtime } from "@zemd/std-modules/env";
import { Predicate } from "@zemd/std-modules/predicate";

const runtime: Runtime.Type = Env.getRuntimeKey();
const host = Env.required("HOST", Predicate.isNonBlankString);
const port = Env.portOptional("PORT") ?? 8080;
const retries = Env.intRequired("RETRIES", (count) => count >= 0);
const api = Env.urlRequired("API_URL", (url) => url.protocol === "https:");
const mode = Env.oneOfRequired("MODE", ["development", "production", "test"]);
```

Readers look up a key on each call. If the key is missing, optional readers return
`undefined` and required readers throw. Both reject invalid values. A present empty string
is valid for `Env.required("HOST")`. The string readers preserve whitespace.

Every required reader accepts an optional synchronous predicate as its last argument.
It runs after parsing and built-in checks. For example, `Env.intRequired` passes a number
and `Env.urlRequired` passes a `URL`. Returning `false` raises a `TypeError` that names
the variable and omits its value. A successful check returns the original parsed value.

| Optional            | Required            | Behavior                                                             |
| ------------------- | ------------------- | -------------------------------------------------------------------- |
| `Env.optional`      | `Env.required`      | Read a string.                                                       |
| `Env.intOptional`   | `Env.intRequired`   | Parse with `Number.parseInt(value, 10)` and reject `NaN`.            |
| `Env.boolOptional`  | `Env.boolRequired`  | Accept true/false, 1/0, on/off or yes/no, ignoring case.             |
| `Env.portOptional`  | `Env.portRequired`  | Parse an integer from 1024 through 65535.                            |
| `Env.urlOptional`   | `Env.urlRequired`   | Construct a URL.                                                     |
| `Env.jsonOptional`  | `Env.jsonRequired`  | Parse JSON text. A type argument does not validate the parsed value. |
| `Env.regexOptional` | `Env.regexRequired` | Match the regular expression passed as the second argument.          |
| `Env.oneOfOptional` | `Env.oneOfRequired` | Match a value from the list passed as the second argument.           |

The package selects its reader using [WinterTC runtime keys](https://github.com/WinterTC55/runtime-keys/blob/main/runtime-keys.json).
`Env.getRuntimeKey()` reports the selected runtime. The default entry detects the host
when possible and returns `undefined` for missing variables on hosts without an environment.

Use `Runtime.getUserAgentPrefix(runtime)` in place of `knownUserAgents[runtime]`.
`Runtime.fromUserAgent("Deno/2.0")` returns `"deno"`. Omit the argument to check the current
user agent. Both helpers return `undefined` when they find no match.

| Condition            | Source                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `workerd`            | Text bindings from [`cloudflare:workers`](https://developers.cloudflare.com/workers/configuration/environment-variables/#import-env-for-global-access). |
| `fastly`             | [`fastly:env`](https://www.fastly.com/documentation/reference/compute/sdks/javascript/js-compute/env/fn.env/) during request handling.                  |
| `deno`               | [`Deno.env.get`](https://docs.deno.com/examples/environment_variables/) with permission to read the requested key.                                      |
| `bun`                | [`Bun.env`](https://bun.com/docs/runtime/environment-variables).                                                                                        |
| `node`, `edge-light` | `process.env` when available.                                                                                                                           |

[Wrangler selects the `workerd` condition](https://developers.cloudflare.com/workers/wrangler/bundling/#conditional-exports).
The reader works without Node compatibility. Access resources and structured JSON bindings
through the Worker's own bindings object. Reading a non-string binding with `Env` throws a
`TypeError`.

#### `@zemd/std-modules/invariant`

| Name                             | Description                                           |
| -------------------------------- | ----------------------------------------------------- |
| `invariant(condition, message?)` | Assert a condition and throw an error if it is falsy. |

#### `@zemd/std-modules/numbers`

```ts
import { Numbers } from "@zemd/std-modules/numbers";

const width = Numbers.clamp(Math.round(320.5), 0, 1024);
```

| Name                        | Description                                                                     |
| --------------------------- | ------------------------------------------------------------------------------- |
| `Numbers.sign`              | Returns -1 for negative numbers, 1 for positive numbers, and 0 for zero.        |
| `Numbers.clamp`             | Restricts a value to be within a specified range defined by values min and max. |
| `Numbers.clamp01`           | Clamps a number between 0 and 1. Equivalent to `Numbers.clamp(x, 0, 1)`.        |
| `Numbers.pingPong`          | Returns a value that increments and decrements between zero and the length.     |
| `Numbers.degreesToRadians`  | Converts degrees to radians.                                                    |
| `Numbers.radiansToDegrees`  | Converts radians to degrees.                                                    |
| `Numbers.wrap`              | Wraps a value within a specified range [from, to).                              |
| `Numbers.angleDeltaDegrees` | Calculates the difference between two angles in degrees.                        |
| `Numbers.angleDeltaRadians` | Calculates the difference between two angles in radians.                        |
| `Numbers.normalize`         | Normalizes a value within a specified range to a 0-1 scale.                     |
| `Numbers.nextPowerOfTwo`    | Returns the next power of two greater than or equal to the given number.        |
| `Numbers.gcd`               | Returns the greatest common divisor of two safe integers.                       |

#### `@zemd/std-modules/dom`

Common checks and lookups live on `Dom`. Use `Dom.Iterate` for a `for...of` loop
and `Dom.TreeWalker` when you need a native `TreeWalker`. Tag names match
`Element.tagName` exactly, so use uppercase names for HTML elements.

`Dom.Fragment.toString(fragment)` returns the fragment's HTML and leaves its
original nodes in place. An empty fragment produces an empty string.

```ts
import { Dom } from "@zemd/std-modules/dom";

for (const heading of Dom.Iterate.elementsWithTagName(document.body, "H2")) {
  const text = Dom.getNearestChildTextNode(heading);
  if (text) {
    Dom.Caret.moveToNode(text, text.length);
    break;
  }
}
```

The following helpers moved into namespaces in 1.0.

| Previous name                        | 1.0 name                                | Behavior                                                                         |
| ------------------------------------ | --------------------------------------- | -------------------------------------------------------------------------------- |
| `moveCaretToElement`                 | `Dom.Caret.moveToElement`               | Place the caret in the element's first child, if present.                        |
| `moveCaretToNode`                    | `Dom.Caret.moveToNode`                  | Place the caret at a node offset.                                                |
| `selectRange`                        | `Dom.Selection.selectRange`             | Replace the selection with a range between two text offsets.                     |
| `isSelectedWith`                     | `Dom.Selection.isWrappedIn`             | Check whether every selected text node has a matching ancestor inside its block. |
| `isSelectionBold`                    | `Dom.Selection.isBold`                  | Check for `STRONG`.                                                              |
| `isSelectionItalic`                  | `Dom.Selection.isItalic`                | Check for `EM`.                                                                  |
| `isSelectionUnderline`               | `Dom.Selection.isUnderline`             | Check for `U`.                                                                   |
| `isSelectionStrikeThrough`           | `Dom.Selection.isStrikeThrough`         | Check for `S`.                                                                   |
| `isSelectionCode`                    | `Dom.Selection.isCode`                  | Check for `CODE`.                                                                |
| `createElementWithTagNameIterator`   | `Dom.Iterate.elementsWithTagName`       | Yield matching descendants in document order.                                    |
| `createParentElementsIterator`       | `Dom.Iterate.parentElements`            | Start at the node itself if it is an element and stop before its block.          |
| `createRangeWalkerIterator`          | `Dom.Iterate.textInRange`               | Yield text nodes intersecting a range.                                           |
| `createCommentTreeWalker`            | `Dom.TreeWalker.forComments`            | Match comments by prefix.                                                        |
| `createElementWithTagNameTreeWalker` | `Dom.TreeWalker.forElementsWithTagName` | Match elements by tag name.                                                      |
| `createRangeTreeWalker`              | `Dom.TreeWalker.forRange`               | Match text nodes or elements intersecting a range.                               |
| `experimental_cloneTree`             | `Dom.Experimental.cloneTree`            | Clone part of a tree around a text node.                                         |

For the remaining helpers, prefix the original name with `Dom.`.

| Name                                  | Description                                                             |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `Dom.isDocumentFragment`              | Check for a document fragment.                                          |
| `Dom.isHTMLElement`                   | Check whether a node is an element.                                     |
| `Dom.isComment`                       | Check for a comment node.                                               |
| `Dom.isText`                          | Check for a text node.                                                  |
| `Dom.isContentEditable`               | Check for a `contenteditable` attribute.                                |
| `Dom.isBlockElement`                  | Check for both `contenteditable` and a nonempty `data-block` attribute. |
| `Dom.copyAttributes`                  | Copy allowed attributes, excluding forbidden names.                     |
| `Dom.removeNestedElementsWithTagName` | Unwrap matching elements in a document fragment.                        |
| `Dom.getCommentNode`                  | Find the first comment with a given prefix.                             |
| `Dom.getElementByClientCoordinates`   | Find a child by its vertical position relative to the pointer.          |
| `Dom.getNearestBlockElement`          | Find the nearest ancestor matching `Dom.isBlockElement`.                |
| `Dom.getNearestChildTextNode`         | Find the first text node in a subtree, including its root.              |
| `Dom.getNextSiblings`                 | Collect following sibling nodes, deep-cloning them by default.          |
| `Dom.getParentElements`               | Collect ancestors from the parent up to but excluding its block.        |

#### `@zemd/std-modules/errors`

```ts
import { Errors } from "@zemd/std-modules/errors";

const err = Errors.make("Request failed", { code: "TIMEOUT", retryAfter: 30 });
const missing = Errors.Http.notFound({ code: 404, resource: "article" });

if (Errors.isRoot(err)) {
  const delay = err.cause["retryAfter"];
  if (typeof delay === "number") {
    console.log(err.cause.code, delay);
  }
}
```

`Errors.make`, `Errors.typeError`, `Errors.syntaxError` and `Errors.rangeError` construct
native errors. The optional second argument is an existing error or an `Errors.CauseObject`.
Known fields retain their types, including
`code?: string | number`. Custom fields have type `unknown`. Narrow them before use.

Byte fields accept `Uint8Array`, including Node buffers. Responses can be Fetch responses
or HTTP messages with headers and an optional status code. No Node type package is required.

- `Errors.asCause(value)` preserves an error or cause object and wraps other values in an error.
- `Errors.isCauseObject(value)` checks for a non-null, non-array object.
- `Errors.isRoot(value)` checks for an error with an object cause. These guards check the
  container only. Validate individual fields when accepting external data.

HTTP factories such as `Errors.Http.notFound()` create an error with the corresponding
HTTP message and a cause that includes the status and any supplied fields.

<details>
<summary>Errors.Http factories</summary>

| Factory                                     | HTTP status                         |
| ------------------------------------------- | ----------------------------------- |
| `Errors.Http.badRequest`                    | 400 Bad Request                     |
| `Errors.Http.unauthorized`                  | 401 Unauthorized                    |
| `Errors.Http.paymentRequired`               | 402 Payment Required                |
| `Errors.Http.forbidden`                     | 403 Forbidden                       |
| `Errors.Http.notFound`                      | 404 Not Found                       |
| `Errors.Http.methodNotAllowed`              | 405 Method Not Allowed              |
| `Errors.Http.notAcceptable`                 | 406 Not Acceptable                  |
| `Errors.Http.proxyAuthenticationRequired`   | 407 Proxy Authentication Required   |
| `Errors.Http.requestTimeout`                | 408 Request Timeout                 |
| `Errors.Http.conflict`                      | 409 Conflict                        |
| `Errors.Http.gone`                          | 410 Gone                            |
| `Errors.Http.lengthRequired`                | 411 Length Required                 |
| `Errors.Http.preconditionFailed`            | 412 Precondition Failed             |
| `Errors.Http.payloadTooLarge`               | 413 Payload Too Large               |
| `Errors.Http.uriTooLong`                    | 414 URI Too Long                    |
| `Errors.Http.unsupportedMediaType`          | 415 Unsupported Media Type          |
| `Errors.Http.rangeNotSatisfiable`           | 416 Range Not Satisfiable           |
| `Errors.Http.expectationFailed`             | 417 Expectation Failed              |
| `Errors.Http.imATeapot`                     | 418 I'm a teapot                    |
| `Errors.Http.misdirectedRequest`            | 421 Misdirected Request             |
| `Errors.Http.unprocessableEntity`           | 422 Unprocessable Entity            |
| `Errors.Http.locked`                        | 423 Locked                          |
| `Errors.Http.failedDependency`              | 424 Failed Dependency               |
| `Errors.Http.tooEarly`                      | 425 Too Early                       |
| `Errors.Http.upgradeRequired`               | 426 Upgrade Required                |
| `Errors.Http.preconditionRequired`          | 428 Precondition Required           |
| `Errors.Http.tooManyRequests`               | 429 Too Many Requests               |
| `Errors.Http.requestHeaderFieldsTooLarge`   | 431 Request Header Fields Too Large |
| `Errors.Http.unavailableForLegalReasons`    | 451 Unavailable For Legal Reasons   |
| `Errors.Http.internalServerError`           | 500 Internal Server Error           |
| `Errors.Http.notImplemented`                | 501 Not Implemented                 |
| `Errors.Http.badGateway`                    | 502 Bad Gateway                     |
| `Errors.Http.serviceUnavailable`            | 503 Service Unavailable             |
| `Errors.Http.gatewayTimeout`                | 504 Gateway Timeout                 |
| `Errors.Http.httpVersionNotSupported`       | 505 HTTP Version Not Supported      |
| `Errors.Http.variantAlsoNegotiates`         | 506 Variant Also Negotiates         |
| `Errors.Http.insufficientStorage`           | 507 Insufficient Storage            |
| `Errors.Http.loopDetected`                  | 508 Loop Detected                   |
| `Errors.Http.notExtended`                   | 510 Not Extended                    |
| `Errors.Http.networkAuthenticationRequired` | 511 Network Authentication Required |

</details>

#### `@zemd/std-modules/predicate`

A `Predicate.Type<A>` takes a value of type `A` and returns a boolean. A
`Predicate.Refinement<A, B>` is a TypeScript type guard that narrows `A` to `B`.

```ts
import { Env } from "@zemd/std-modules/env";
import { Predicate } from "@zemd/std-modules/predicate";

const isToken = Predicate.and(Predicate.isNonBlankString, (value) => value.length >= 32);
const token = Env.required("TOKEN", isToken);

const labels = ["", " ", "blue", null]
  .filter(Predicate.isString)
  .filter(Predicate.isNonBlankString);
// ["blue"]
```

| Predicate                    | Accepts                                                    |
| ---------------------------- | ---------------------------------------------------------- |
| `Predicate.isString`         | Any string, including `""`.                                |
| `Predicate.isNonEmptyString` | Strings with at least one character, including whitespace. |
| `Predicate.isNonBlankString` | Strings with at least one non-whitespace character.        |
| `Predicate.isDefined`        | Any value except `undefined`, including `null`.            |
| `Predicate.isNotNullable`    | Any value except `null` and `undefined`.                   |

`Predicate.and(a, b)` requires both checks to pass. `Predicate.or(a, b)` requires at
least one. `Predicate.not(a)` reverses a check. Use `Predicate.every(...checks)` and
`Predicate.some(...checks)` for any number of checks. Checks run left to right and
stop as soon as the result is known. With no checks, `every` accepts and `some` rejects.

#### `@zemd/std-modules/promises`

| Name             | Description                                             |
| ---------------- | ------------------------------------------------------- |
| `Promises.sleep` | Pause execution for a specified number of milliseconds. |

## License

All packages in this monorepo are licensed under **Blue Oak Model License** 😇.

## 💙 💛 Donate

[![](https://img.shields.io/static/v1?label=UNITED24&message=support%20Ukraine&color=blue)](https://u24.gov.ua/)
