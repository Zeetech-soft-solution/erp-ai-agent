/**
 * Results kept on the server.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import { notIncluded } from "../../structure/notIncluded";

export interface ResultHandle {
  name: string;
  source: string;
  rows: Record<string, unknown>[];
  total?: number;
  complete: boolean;
}

export function keepResult(_rows: Record<string, unknown>[], _source: string): ResultHandle {
  return notIncluded("results.keepResult");
}
