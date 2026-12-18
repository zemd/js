/**
 * The Standard Schema v1 interface (https://standardschema.dev), vendored so that schemas from
 * any compliant library (Zod, Valibot, ArkType, …) work without adding a dependency.
 *
 * @module internal/StandardSchema
 */

/** A schema that validates `unknown` input and produces `Output`. */
export interface Type<Input = unknown, Output = Input> {
  readonly "~standard": Props<Input, Output>;
}

export interface Props<Input = unknown, Output = Input> {
  readonly version: 1;
  readonly vendor: string;
  readonly validate: (value: unknown) => Result<Output> | Promise<Result<Output>>;
  readonly types?: Types<Input, Output> | undefined;
}

export type Result<Output> = SuccessResult<Output> | FailureResult;

export interface SuccessResult<Output> {
  readonly value: Output;
  readonly issues?: undefined;
}

export interface FailureResult {
  readonly issues: ReadonlyArray<Issue>;
}

/** One validation problem reported by a schema. */
export interface Issue {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | PathSegment> | undefined;
}

export interface PathSegment {
  readonly key: PropertyKey;
}

export interface Types<Input = unknown, Output = Input> {
  readonly input: Input;
  readonly output: Output;
}

/** The validated output type of a schema. */
export type InferOutput<Schema extends Type> = NonNullable<Schema["~standard"]["types"]>["output"];

export const is = (value: unknown): value is Type => {
  return (
    typeof value === "object" &&
    value !== null &&
    "~standard" in value &&
    typeof value["~standard"] === "object" &&
    value["~standard"] !== null
  );
};
