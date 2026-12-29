/** Type-check the published entry points without Node or document globals. */
import { Env, Runtime } from "@zemd/std-modules/env";
import { Errors } from "@zemd/std-modules/errors";
import { invariant } from "@zemd/std-modules/invariant";
import { Numbers } from "@zemd/std-modules/numbers";
import { Objects } from "@zemd/std-modules/objects";
import { Predicate } from "@zemd/std-modules/predicate";
import { Promises } from "@zemd/std-modules/promises";

import type { ValueOf } from "@zemd/std-modules/types";

const runtime: Runtime.Type = Env.getRuntimeKey();
Runtime.getUserAgentPrefix(Runtime.fromUserAgent() ?? runtime);

const isName: Predicate.Type<string> = Predicate.and(Predicate.isNonBlankString, (value) => {
  return value.length <= 64;
});
const isText: Predicate.Refinement<unknown, string> = Predicate.isString;
const mode: "dev" | "prod" = Env.oneOfRequired("MODE", ["dev", "prod"], isName);
const values: unknown[] = [mode, Env.required("NAME", isName), null];
const names: string[] = values.filter(isText);
invariant(names.every(isName));
// @ts-expect-error Port checks receive numbers.
Env.portRequired("PORT", isName);

const cause: Errors.CauseObject = { code: 409, runtime, requestId: "a" };
const details: Errors.CauseObject = { code: "CONFLICT", response: new Response(), cause };

Errors.make("conflict", details);
Errors.Http.conflict(cause);
Errors.make("custom", { customField: true });
// @ts-expect-error Known properties retain their declared types.
Errors.make("invalid", { code: false });
// @ts-expect-error Custom diagnostics require narrowing.
cause["requestId"].toUpperCase();

const status: ValueOf<{ status: number }> = Numbers.clamp(409, 400, 599);
invariant(Objects.get({ status }, "status") === status);
void Promises.sleep(1);
