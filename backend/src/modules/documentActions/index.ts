/**
 * What can happen next on a document, and running it after the user agrees.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import type { ActionStep, DocumentRef } from "../../workflow";
import { notIncluded } from "../../structure/notIncluded";

export async function documentActions(_document: DocumentRef): Promise<ActionStep[]> {
  return notIncluded("document.actions");
}

export async function runDocumentAction(_step: ActionStep): Promise<unknown> {
  return notIncluded("document.action");
}
