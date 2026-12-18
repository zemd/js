/**
 * Out-of-band details that transformers attach to responses and errors.
 *
 * @module internal/Metadata
 */

/** One followed redirect. */
export interface RedirectHop {
  /** The URL that returned the redirect. */
  readonly from: string;
  /** The resolved `Location` URL. */
  readonly to: string;
  /** The redirect status code. */
  readonly status: number;
  /** The method used for the next request. */
  readonly method: string;
}

/** The URL and method of a request that produced a response or failed. */
export interface RequestMetadata {
  readonly url: string;
  readonly method: string;
}

export const attempts = new WeakMap<object, number>();
export const redirects = new WeakMap<object, ReadonlyArray<RedirectHop>>();
/** Recorded by `Transport.make` so that errors raised while decoding a response can name it. */
export const requests = new WeakMap<object, RequestMetadata>();

const isObject = (value: unknown): value is object => {
  return (typeof value === "object" && value !== null) || typeof value === "function";
};

export const record = <Value>(
  store: WeakMap<object, Value>,
  target: unknown,
  value: Value,
): void => {
  if (isObject(target)) {
    store.set(target, value);
  }
};

export const read = <Value>(store: WeakMap<object, Value>, target: unknown): Value | undefined => {
  return isObject(target) ? store.get(target) : undefined;
};
