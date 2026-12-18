/**
 * Credential redaction shared by debug logging and error messages.
 *
 * @module internal/Redact
 */

export const SENSITIVE_FIELD =
  /(?:^|[-_.])(api[-_.]?key|auth(?:orization)?|cookie|credential|jwt|key|password|secret|session|sig(?:nature)?|token)(?:$|[-_.])/i;
export const REDACTED = "[REDACTED]";

/** Redacts user information and recognized credential parameters in the query and fragment. */
export const url = (input: string): string => {
  const absolute = URL.canParse(input);
  let parsed: URL;
  try {
    parsed = new URL(input, absolute ? undefined : "https://debug.invalid");
  } catch {
    return "[invalid URL]";
  }
  if (parsed.username) {
    parsed.username = REDACTED;
  }
  if (parsed.password) {
    parsed.password = REDACTED;
  }
  for (const key of parsed.searchParams.keys()) {
    if (SENSITIVE_FIELD.test(key)) {
      parsed.searchParams.set(key, REDACTED);
    }
  }
  if (parsed.hash.includes("=")) {
    const fragment = new URLSearchParams(parsed.hash.slice(1));
    for (const key of fragment.keys()) {
      if (SENSITIVE_FIELD.test(key)) {
        fragment.set(key, REDACTED);
      }
    }
    parsed.hash = fragment.toString();
  }
  return absolute ? parsed.toString() : `${parsed.pathname}${parsed.search}${parsed.hash}`;
};
