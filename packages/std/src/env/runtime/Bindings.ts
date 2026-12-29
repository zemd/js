/** Workers can expose resources alongside text bindings. Never coerce them into strings. */
export const read = (
  bindings: Record<string, unknown> | undefined,
  name: string,
): string | undefined => {
  if (!bindings || !Object.hasOwn(bindings, name)) {
    return undefined;
  }
  const value = bindings[name];
  if (value !== undefined && typeof value !== "string") {
    throw new TypeError(`Environment variable "${name}" must be a string`);
  }
  return value;
};
