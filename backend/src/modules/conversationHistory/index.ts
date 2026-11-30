/**
 * Earlier questions of a conversation.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import { notIncluded } from "../../structure/notIncluded";

export async function readHistory(_conversationId: string, _question: number): Promise<string> {
  return notIncluded("chat.history");
}
