/**
 * The control points that keep the agent governed, enforced in code outside the model.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

/** Where a control acts in a question. */
export type ControlStage = "before-model" | "before-call" | "at-the-erp" | "after-answer";

export interface ControlPoint {
  name: ControlName;
  stage: ControlStage;
  /** What it guarantees, in one line. */
  guarantees: string;
}

export type ControlName =
  /** Every ERP call runs as the signed-in user: the ERP's own permissions decide. */
  | "user-permissions"
  /** Only the tools this connector, this deployment and this user's access allow are offered. */
  | "tool-exposure"
  /** Reading or writing a document type can be switched off in settings. */
  | "read-write-switches"
  /** A change is proposed first; it runs only after the user agrees. */
  | "confirm-before-write"
  /** New documents are saved in the ERP's draft state; committing goes through the ERP's own workflow. */
  | "draft-first"
  /** Approvals, submit and cancel are the ERP's own workflow steps, offered as the ERP reports them. */
  | "erp-workflow"
  /** Most steps, most ERP fetches and repeated calls per question are capped. */
  | "question-limits"
  /** Table results stay on the server under a name; the model works by name, not by rows. */
  | "data-minimisation"
  /** The ERP's own refusal is passed on in its own words, never worked around. */
  | "erp-refusals"
  /** Every question, tool call and answer is logged with who asked and what ran. */
  | "audit-trail";

/** The control points of this agent, in the order a question meets them. Fill in your own guarantees. */
export const CONTROLS: ControlPoint[] = [];
