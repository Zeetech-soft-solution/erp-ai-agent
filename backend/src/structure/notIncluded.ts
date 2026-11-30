/**
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

/** Thrown by every structure-only function: the part exists, its implementation is yours to write. */
export class NotIncludedError extends Error {
  constructor(part: string) {
    super(`${part}: structure only, not included in this distribution`);
    this.name = "NotIncludedError";
  }
}

export function notIncluded(part: string): never {
  throw new NotIncludedError(part);
}
