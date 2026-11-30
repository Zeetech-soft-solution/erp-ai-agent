/**
 * Next steps on a document, as the ERP offers them.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

export interface DocumentRef {
  entityKey: string;
  id: string;
}

export type ActionKind = "workflow" | "submit" | "cancel" | "make" | "server";

export interface ActionStep {
  document: DocumentRef;
  kind: ActionKind;
  action?: string;
  label: string;
}
