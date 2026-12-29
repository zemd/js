import * as ErrorFactory from "./ErrorFactory.ts";

import type * as Cause from "./Cause.ts";

export const make = (message: string, cause?: Cause.Type, from?: ErrorFactory.From): Error => {
  return ErrorFactory.create(Error, from ?? make, message, cause);
};

export const typeError = (
  message: string,
  cause?: Cause.Type,
  from?: ErrorFactory.From,
): TypeError => {
  return ErrorFactory.create(TypeError, from ?? typeError, message, cause);
};

export const syntaxError = (
  message: string,
  cause?: Cause.Type,
  from?: ErrorFactory.From,
): SyntaxError => {
  return ErrorFactory.create(SyntaxError, from ?? syntaxError, message, cause);
};

export const rangeError = (
  message: string,
  cause?: Cause.Type,
  from?: ErrorFactory.From,
): RangeError => {
  return ErrorFactory.create(RangeError, from ?? rangeError, message, cause);
};
