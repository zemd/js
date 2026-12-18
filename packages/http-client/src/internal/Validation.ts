/**
 * HTTP syntax checks matching what the Fetch API accepts.
 *
 * @module internal/Validation
 */

/** RFC 9110 token: the characters allowed in method and header names. */
const HTTP_TOKEN = /^[!#$%&'*+\-.^_`|~\dA-Za-z]+$/;

export const isMethod = (value: string): boolean => {
  return HTTP_TOKEN.test(value);
};

export const isHeaderName = (value: string): boolean => {
  return HTTP_TOKEN.test(value);
};

/** Latin-1 only (Headers converts values to ByteString) and no NUL, CR, or LF. */
export const isHeaderValue = (value: string): boolean => {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code > 0xff || code === 0x00 || code === 0x0a || code === 0x0d) {
      return false;
    }
  }
  return true;
};

export const assertHeader = (name: string, value?: string): void => {
  if (!isHeaderName(name)) {
    throw new TypeError("Invalid HTTP header name.", { cause: { received: name } });
  }
  if (value !== undefined && !isHeaderValue(value)) {
    throw new TypeError(`Invalid value for HTTP header "${name}".`);
  }
};

/** Normalizes a list of origins, such as `https://api.example.com`. */
export const origins = (values: ReadonlyArray<string>): ReadonlySet<string> => {
  return new Set(
    values.map((value) => {
      if (!URL.canParse(value)) {
        throw new TypeError("Invalid origin.", { cause: { received: value } });
      }
      return new URL(value).origin;
    }),
  );
};
