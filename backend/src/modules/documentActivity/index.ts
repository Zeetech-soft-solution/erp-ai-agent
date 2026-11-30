/**
 * A document's comments, activity and attachments, and adding to it after the user agrees.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import type { DocumentRef } from "../../workflow";
import { notIncluded } from "../../structure/notIncluded";

export interface ActivityAnswer {
  comments: string[];
  activity: string[];
  files: { file: string; line: string }[];
}

export async function documentActivity(_document: DocumentRef): Promise<ActivityAnswer> {
  return notIncluded("document.activity");
}

export async function documentAttachment(_document: DocumentRef, _file: string): Promise<{ fileName: string; text: string }> {
  return notIncluded("document.attachment");
}

export async function addComment(_document: DocumentRef, _text: string): Promise<unknown> {
  return notIncluded("document.comment");
}

export async function attachFile(_document: DocumentRef, _heldFile: string): Promise<unknown> {
  return notIncluded("document.attach_file");
}
