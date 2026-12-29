/** A synchronous check on a value. */
export type Type<A> = (value: A) => boolean;

/** A check that narrows the input type when it succeeds. */
export type Refinement<A, B extends A> = (value: A) => value is B;

export const and = <A>(left: Type<A>, right: Type<A>): Type<A> => {
  return (value) => {
    return left(value) && right(value);
  };
};

export const or = <A>(left: Type<A>, right: Type<A>): Type<A> => {
  return (value) => {
    return left(value) || right(value);
  };
};

export const not = <A>(predicate: Type<A>): Type<A> => {
  return (value) => {
    return !predicate(value);
  };
};

/** Stop at the first failed check. With no checks, accept every value. */
export const every = <A>(...predicates: Type<A>[]): Type<A> => {
  return (value) => {
    for (const predicate of predicates) {
      if (!predicate(value)) {
        return false;
      }
    }
    return true;
  };
};

/** Stop at the first successful check. With no checks, reject every value. */
export const some = <A>(...predicates: Type<A>[]): Type<A> => {
  return (value) => {
    for (const predicate of predicates) {
      if (predicate(value)) {
        return true;
      }
    }
    return false;
  };
};

export const isDefined = <A>(value: A): value is Exclude<A, undefined> => {
  return value !== undefined;
};

export const isNotNullable = <A>(value: A): value is NonNullable<A> => {
  return value !== null && value !== undefined;
};

export const isString = (value: unknown): value is string => {
  return typeof value === "string";
};

/** Accept whitespace and reject the empty string. */
export const isNonEmptyString = (value: string): boolean => {
  return isString(value) && value.length > 0;
};

/** Require at least one non-whitespace character. */
export const isNonBlankString = (value: string): boolean => {
  return isString(value) && value.trim().length > 0;
};
