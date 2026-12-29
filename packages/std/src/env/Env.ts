/** Environment readers share the same validation rules across runtime entry points. */
import * as Source from "./runtime/Source.ts";

import type * as Predicate from "../predicate/Predicate.ts";

export { getRuntimeKey, read as optional } from "./runtime/Source.ts";

const requireValue = <T>(
  envVar: string,
  value: T | undefined,
  predicate?: Predicate.Type<T>,
): T => {
  if (value === undefined) {
    throw new Error(`Environment variable "${envVar}" is required`);
  }
  if (predicate !== undefined && !predicate(value)) {
    throw new TypeError(`Environment variable "${envVar}" failed validation`);
  }
  return value;
};

export const required = (envVar: string, predicate?: Predicate.Type<string>): string => {
  return requireValue(envVar, Source.read(envVar), predicate);
};

export const intOptional = (envVar: string): number | undefined => {
  const value = Source.read(envVar);

  if (value === undefined) {
    return undefined;
  }

  const num = Number.parseInt(value, 10);

  if (Number.isNaN(num)) {
    throw new TypeError(`Environment variable "${envVar}" must be a number`);
  }

  return num;
};

export const intRequired = (envVar: string, predicate?: Predicate.Type<number>): number => {
  return requireValue(envVar, intOptional(envVar), predicate);
};

export const boolOptional = (envVar: string): boolean | undefined => {
  const value = Source.read(envVar);

  if (value === undefined) {
    return undefined;
  }

  if (["true", "1", "on", "yes"].includes(value.toLowerCase())) {
    return true;
  }

  if (["false", "0", "off", "no"].includes(value.toLowerCase())) {
    return false;
  }

  throw new TypeError(
    `Environment variable "${envVar}" must be a boolean (true/false/1/0/on/off/yes/no)`,
  );
};

export const boolRequired = (envVar: string, predicate?: Predicate.Type<boolean>): boolean => {
  return requireValue(envVar, boolOptional(envVar), predicate);
};

export const portOptional = (envVar: string): number | undefined => {
  const value = intOptional(envVar);

  if (value === undefined) {
    return undefined;
  }

  // Port numbers from 0 to 1023 are reserved for common TCP/IP applications and are called well-known ports
  if (value < 1024 || value > 65_535) {
    throw new RangeError(`Environment variable "${envVar}" must be a valid port number`);
  }

  return value;
};

export const portRequired = (envVar: string, predicate?: Predicate.Type<number>): number => {
  return requireValue(envVar, portOptional(envVar), predicate);
};

export const urlOptional = (envVar: string): URL | undefined => {
  const value = Source.read(envVar);

  if (value === undefined) {
    return undefined;
  }

  try {
    return new URL(value);
  } catch (err: unknown) {
    const error = new TypeError(`Environment variable "${envVar}" must be a valid URL`);
    error.cause = err;
    throw error;
  }
};

export const urlRequired = (envVar: string, predicate?: Predicate.Type<URL>): URL => {
  return requireValue(envVar, urlOptional(envVar), predicate);
};

export const jsonOptional = <T>(envVar: string): T | undefined => {
  const value = Source.read(envVar);

  if (value === undefined) {
    return undefined;
  }

  try {
    return JSON.parse(value) as T;
  } catch (err: unknown) {
    const error = new SyntaxError(`Environment variable "${envVar}" must be a valid JSON string`);
    error.cause = err;
    throw error;
  }
};

export const jsonRequired = <T>(envVar: string, predicate?: Predicate.Type<T>): T => {
  return requireValue(envVar, jsonOptional<T>(envVar), predicate);
};

export const regexOptional = (envVar: string, regex: RegExp): string | undefined => {
  const value = Source.read(envVar);

  if (value === undefined) {
    return undefined;
  }

  if (!regex.test(value)) {
    throw new SyntaxError(`Environment variable "${envVar}" must match the regex pattern`);
  }

  return value;
};

export const regexRequired = (
  envVar: string,
  regex: RegExp,
  predicate?: Predicate.Type<string>,
): string => {
  return requireValue(envVar, regexOptional(envVar, regex), predicate);
};

export const oneOfOptional = <T extends string>(
  envVar: string,
  values: readonly T[],
): T | undefined => {
  const value = Source.read(envVar);

  if (value === undefined) {
    return undefined;
  }

  const match = values.find((allowed) => {
    return allowed === value;
  });
  if (match === undefined) {
    throw new RangeError(
      `Environment variable "${envVar}" must be one of the allowed values. "${value}" was provided.`,
    );
  }

  return match;
};

export const oneOfRequired = <T extends string>(
  envVar: string,
  values: readonly T[],
  predicate?: Predicate.Type<NoInfer<T>>,
): T => {
  return requireValue(envVar, oneOfOptional(envVar, values), predicate);
};
