---
"@zemd/nestjs-pino-logger": patch
---

Mirror NestJS 12.6 `ConsoleLogger` argument parsing: treat an `undefined` second argument to `error`/`fatal` as an absent stack, use the updated stack-trace detection, and never treat a lone message as a stack.
