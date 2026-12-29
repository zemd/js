/** HTTP errors keep the status on the native error's cause. */
import * as ErrorFactory from "./ErrorFactory.ts";

import type * as Cause from "./Cause.ts";

type Factory = (cause?: Cause.Type, from?: ErrorFactory.From) => Error;

const httpError = (status: number, message: string): Factory => {
  const make: Factory = (cause, from) => {
    return ErrorFactory.create(
      Error,
      from ?? make,
      message,
      Object.assign(cause ?? {}, { status }),
    );
  };
  return make;
};

export const badRequest: Factory = /* @__PURE__ */ httpError(400, "Bad Request");
export const unauthorized: Factory = /* @__PURE__ */ httpError(401, "Unauthorized");
export const paymentRequired: Factory = /* @__PURE__ */ httpError(402, "Payment Required");
export const forbidden: Factory = /* @__PURE__ */ httpError(403, "Forbidden");
export const notFound: Factory = /* @__PURE__ */ httpError(404, "Not Found");
export const methodNotAllowed: Factory = /* @__PURE__ */ httpError(405, "Method Not Allowed");
export const notAcceptable: Factory = /* @__PURE__ */ httpError(406, "Not Acceptable");
export const proxyAuthenticationRequired: Factory = /* @__PURE__ */ httpError(
  407,
  "Proxy Authentication Required",
);
export const requestTimeout: Factory = /* @__PURE__ */ httpError(408, "Request Timeout");
export const conflict: Factory = /* @__PURE__ */ httpError(409, "Conflict");
export const gone: Factory = /* @__PURE__ */ httpError(410, "Gone");
export const lengthRequired: Factory = /* @__PURE__ */ httpError(411, "Length Required");
export const preconditionFailed: Factory = /* @__PURE__ */ httpError(412, "Precondition Failed");
export const payloadTooLarge: Factory = /* @__PURE__ */ httpError(413, "Payload Too Large");
export const uriTooLong: Factory = /* @__PURE__ */ httpError(414, "URI Too Long");
export const unsupportedMediaType: Factory = /* @__PURE__ */ httpError(
  415,
  "Unsupported Media Type",
);
export const rangeNotSatisfiable: Factory = /* @__PURE__ */ httpError(416, "Range Not Satisfiable");
export const expectationFailed: Factory = /* @__PURE__ */ httpError(417, "Expectation Failed");
export const imATeapot: Factory = /* @__PURE__ */ httpError(418, "I'm a teapot");
export const misdirectedRequest: Factory = /* @__PURE__ */ httpError(421, "Misdirected Request");
export const unprocessableEntity: Factory = /* @__PURE__ */ httpError(422, "Unprocessable Entity");
export const locked: Factory = /* @__PURE__ */ httpError(423, "Locked");
export const failedDependency: Factory = /* @__PURE__ */ httpError(424, "Failed Dependency");
export const tooEarly: Factory = /* @__PURE__ */ httpError(425, "Too Early");
export const upgradeRequired: Factory = /* @__PURE__ */ httpError(426, "Upgrade Required");
export const preconditionRequired: Factory = /* @__PURE__ */ httpError(
  428,
  "Precondition Required",
);
export const tooManyRequests: Factory = /* @__PURE__ */ httpError(429, "Too Many Requests");
export const requestHeaderFieldsTooLarge: Factory = /* @__PURE__ */ httpError(
  431,
  "Request Header Fields Too Large",
);
export const unavailableForLegalReasons: Factory = /* @__PURE__ */ httpError(
  451,
  "Unavailable For Legal Reasons",
);
export const internalServerError: Factory = /* @__PURE__ */ httpError(500, "Internal Server Error");
export const notImplemented: Factory = /* @__PURE__ */ httpError(501, "Not Implemented");
export const badGateway: Factory = /* @__PURE__ */ httpError(502, "Bad Gateway");
export const serviceUnavailable: Factory = /* @__PURE__ */ httpError(503, "Service Unavailable");
export const gatewayTimeout: Factory = /* @__PURE__ */ httpError(504, "Gateway Timeout");
export const httpVersionNotSupported: Factory = /* @__PURE__ */ httpError(
  505,
  "HTTP Version Not Supported",
);
export const variantAlsoNegotiates: Factory = /* @__PURE__ */ httpError(
  506,
  "Variant Also Negotiates",
);
export const insufficientStorage: Factory = /* @__PURE__ */ httpError(507, "Insufficient Storage");
export const loopDetected: Factory = /* @__PURE__ */ httpError(508, "Loop Detected");
export const notExtended: Factory = /* @__PURE__ */ httpError(510, "Not Extended");
export const networkAuthenticationRequired: Factory = /* @__PURE__ */ httpError(
  511,
  "Network Authentication Required",
);
