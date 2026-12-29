/** Structural subset shared by HTTP client responses, including Node's IncomingMessage. */
type HttpResponse = {
  statusCode?: number | undefined;
  headers: Uint8Array[] | Record<string, string | string[] | undefined>;
  text?: () => Promise<string> | string;
};

/** Diagnostic details attached to a native Error. */
export type ErrorCauseObject = {
  /** Application-specific diagnostics must be narrowed before use. */
  [key: PropertyKey]: unknown;
  cause?: unknown;
  name?: string;
  code?: string | number;
  offset?: number;
  status?: number | null;
  signal?: string | null;
  cwd?: string;
  command?: string;
  args?: string[];
  stdout?: Uint8Array | string | null;
  stderr?: Uint8Array | string | null;
  response?: Response | HttpResponse;
  url?: URL | string;
};

export type Type = Error | ErrorCauseObject;

export type ErrorWithCauseObject = Error & { cause: ErrorCauseObject };

/** Check the container only. Individual fields may need validation for untrusted input. */
export const isErrorCauseObject = (value: unknown): value is ErrorCauseObject => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};

export const isErrorRoot = (err: unknown): err is ErrorWithCauseObject => {
  return err instanceof Error && isErrorCauseObject(err.cause);
};

export const asErrorCause = (err: unknown): Type => {
  if (err instanceof Error || isErrorCauseObject(err)) {
    return err;
  }
  return new Error(err == null ? "Unknown error" : String(err) || "Unknown error");
};
