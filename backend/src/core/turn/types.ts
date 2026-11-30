/**
 * The shapes a question passes through: its state, and how each stretch ends.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

export interface TurnStep {
  turnId: string;
  user: string;
  messages: unknown[];
}

export type StepOutcome =
  | { status: "continue" }
  | { status: "final"; reply: string; html?: string }
  | { status: "fetch"; request: unknown };
