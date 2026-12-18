/**
 * Response body decoders for `ResponseHandler.match`. A decoder is any function that turns a
 * `Response` into a value; the built-in decoders reject with `parse` or `validation` errors.
 *
 * @module response/Body
 */

import * as Failures from "../internal/Failures.ts";
import * as RequestParams from "../internal/RequestParams.ts";
import * as StandardSchema from "../internal/StandardSchema.ts";

import type * as HttpError from "../HttpError.ts";

/**
 * Turns a response into a value, synchronously or asynchronously. Decoders are the cases of
 * `ResponseHandler.match`, which is itself a decoder: any function such as
 * `(response) => response.headers.get("ETag")` works.
 */
export type Decoder<Value> = (response: Response) => Value | Promise<Value>;

/** Any Standard Schema (Zod, Valibot, ArkType, …) that validates a body as `Output`. */
export type Schema<Output = unknown> = StandardSchema.Type<unknown, Output>;

/** The validated output type of a schema. */
export type InferOutput<S extends Schema> = StandardSchema.InferOutput<S>;

export type { Issue } from "../internal/StandardSchema.ts";

export interface Options {
  /**
   * The maximum number of bytes to read. The rest of the stream is cancelled and a larger body
   * rejects with a `parse` error whose `cause.bodyTruncated` is `true`.
   */
  readonly maxBytes?: number | undefined;
}

/** A body read with a size limit. */
export interface Limited<Body> {
  readonly body: Body;
  /** Whether the body was longer than the limit and was cut off. */
  readonly truncated: boolean;
}

const concat = (chunks: ReadonlyArray<Uint8Array>, length: number): Uint8Array => {
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk.subarray(0, length - offset), offset);
    offset += Math.min(chunk.byteLength, length - offset);
  }
  return bytes;
};

/**
 * Reads at most `maxBytes` bytes of a response body, then cancels the rest of the stream.
 *
 * @param response - The response to read. Its body is consumed.
 * @param [maxBytes=Infinity] - The maximum number of bytes to keep.
 * @returns The bytes read and whether the body was longer than `maxBytes`.
 */
export const readBody = async (
  response: Response,
  maxBytes: number = Infinity,
): Promise<Limited<Uint8Array>> => {
  if (response.body === null) {
    return { body: new Uint8Array(0), truncated: false };
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (length <= maxBytes) {
      const { done, value } = await reader.read();
      if (done) {
        return { body: concat(chunks, length), truncated: false };
      }
      chunks.push(value);
      length += value.byteLength;
    }
  } finally {
    if (length > maxBytes) {
      reader.cancel().catch(() => {});
    }
    reader.releaseLock();
  }
  return { body: concat(chunks, maxBytes), truncated: true };
};

/** Decodes UTF-8, dropping a multi-byte character cut by a size limit. */
const utf8 = ({ body, truncated }: Limited<Uint8Array>): string => {
  return new TextDecoder().decode(body, { stream: truncated });
};

/**
 * Reads at most `maxBytes` bytes of a response body as UTF-8 text.
 * A multi-byte character cut by the limit is dropped.
 *
 * @param response - The response to read. Its body is consumed.
 * @param [maxBytes=Infinity] - The maximum number of bytes to read.
 * @returns The text read and whether the body was longer than `maxBytes`.
 */
export const readText = async (
  response: Response,
  maxBytes: number = Infinity,
): Promise<Limited<string>> => {
  const limited = await readBody(response, maxBytes);
  return { body: utf8(limited), truncated: limited.truncated };
};

/** A body captured for diagnostics, in the shape of the `HttpError` body fields. */
export interface Captured {
  /** The parsed JSON for JSON content types, otherwise the text. */
  readonly body?: unknown;
  readonly rawBody?: string;
  /** A failure reading the body or parsing it as JSON. */
  readonly bodyError?: unknown;
  readonly bodyTruncated?: boolean;
}

const isJson = (response: Response): boolean => {
  const mediaType = response.headers.get("Content-Type")?.split(";", 1)[0]?.trim();
  return mediaType !== undefined && /^application\/(?:json|[^\s/;]+\+json)$/i.test(mediaType);
};

/**
 * Reads a clone of the body for diagnostics, such as an error body, without throwing and
 * without consuming the response. JSON content types are parsed; a truncated body is kept as text.
 *
 * @param response - The response whose body to capture.
 * @param [options] - The size limit.
 * @returns The captured body, or the failure that prevented reading or parsing it.
 */
export const capture = async (response: Response, options?: Options): Promise<Captured> => {
  let limited: Limited<string>;
  try {
    limited = await readText(response.clone(), options?.maxBytes);
  } catch (bodyError) {
    return { bodyError };
  }
  const rawBody = limited.body;
  if (limited.truncated) {
    return { body: rawBody, rawBody, bodyTruncated: true };
  }
  if (isJson(response) && rawBody !== "") {
    try {
      return { body: JSON.parse(rawBody) as unknown, rawBody };
    } catch (bodyError) {
      return { body: rawBody, rawBody, bodyError };
    }
  }
  return { body: rawBody, rawBody };
};

const parseError = (
  response: Response,
  reason: string,
  details: Omit<HttpError.Options, "kind" | "response">,
): HttpError.Type => {
  return Failures.error(`${reason}: ${Failures.describe(response)}`, {
    kind: RequestParams.cancellation(details.originalError) ?? "parse",
    response,
    ...details,
  });
};

/** Reads the whole body within `maxBytes`, rejecting with a `parse` error. */
const read = async (
  response: Response,
  expected: string,
  options: Options | undefined,
): Promise<Uint8Array> => {
  const maxBytes = options?.maxBytes;
  let limited: Limited<Uint8Array>;
  try {
    limited = await readBody(response, maxBytes);
  } catch (originalError) {
    throw parseError(response, `Failed to read response as ${expected}`, { originalError });
  }
  if (limited.truncated) {
    const rawBody = utf8(limited);
    throw parseError(response, `Response body exceeds ${maxBytes} bytes`, {
      body: rawBody,
      rawBody,
      bodyTruncated: true,
    });
  }
  return limited.body;
};

/** Validates a decoded body, rejecting with a `validation` error that lists the issues. */
const validate = async <Output>(
  response: Response,
  schema: Schema<Output>,
  body: unknown,
  rawBody: string,
): Promise<Output> => {
  let result: StandardSchema.Result<Output>;
  try {
    result = await schema["~standard"].validate(body);
  } catch (originalError) {
    throw Failures.error(`Schema failed to validate response: ${Failures.describe(response)}`, {
      kind: "validation",
      response,
      originalError,
      body,
      rawBody,
    });
  }
  if (result.issues !== undefined) {
    throw Failures.error(`Response failed validation: ${Failures.describe(response)}`, {
      kind: "validation",
      response,
      body,
      rawBody,
      issues: result.issues,
    });
  }
  return result.value;
};

/**
 * Decodes the body as JSON. Pass a Standard Schema to validate the result at runtime, or a type
 * argument to only describe it. An empty or malformed body rejects with a `parse` error; a
 * schema rejection with a `validation` error whose `cause.issues` lists the problems.
 *
 * @example
 * ```ts
 * Body.json<User>();          // typed, not checked
 * Body.json(UserSchema);      // typed and validated
 * Body.json({ maxBytes: 1e6 });
 * ```
 */
export const json: {
  <Value = unknown>(options?: Options): Decoder<Value>;
  <S extends Schema>(schema: S, options?: Options): Decoder<InferOutput<S>>;
} = (schemaOrOptions?: Schema | Options, maybeOptions?: Options): Decoder<unknown> => {
  const schema = StandardSchema.is(schemaOrOptions) ? schemaOrOptions : undefined;
  const options = schema === undefined ? (schemaOrOptions as Options | undefined) : maybeOptions;
  return async (response) => {
    const rawBody = utf8({ body: await read(response, "json", options), truncated: false });
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch (originalError) {
      throw parseError(response, "Failed to parse response as json", {
        originalError,
        body: rawBody,
        rawBody,
      });
    }
    return schema === undefined ? body : validate(response, schema, body, rawBody);
  };
};

/** Decodes the body as UTF-8 text. */
export const text = (options?: Options): Decoder<string> => {
  return async (response) => {
    return utf8({ body: await read(response, "text", options), truncated: false });
  };
};

/** Returns the body as bytes. */
export const bytes = (options?: Options): Decoder<Uint8Array> => {
  return (response) => {
    return read(response, "bytes", options);
  };
};

/**
 * Discards the body and returns `undefined`. Use it for responses without content, such as
 * HEAD requests or 204 and 205 statuses.
 */
export const empty = (): Decoder<undefined> => {
  return async (response) => {
    await response.body?.cancel().catch(() => {});
    return undefined;
  };
};

/** Returns the response itself, unread. */
export const raw = (): Decoder<Response> => {
  return async (response) => {
    return response;
  };
};
