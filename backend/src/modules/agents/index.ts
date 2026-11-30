/**
 * The delegation tools of the main agent.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import { notIncluded } from "../../structure/notIncluded";

export const AGENT_TOOLS = {
  delegate: {
    name: "agent.delegate",
    parameters: { type: "object", properties: { agent: { type: "string" }, task: { type: "string" } }, required: ["agent", "task"] },
  },
  parallel: {
    name: "agents.parallel",
    parameters: { type: "object", properties: { tasks: { type: "array", items: { type: "object" } } }, required: ["tasks"] },
  },
} as const;

export async function delegate(_args: unknown): Promise<unknown> {
  return notIncluded("agent.delegate");
}
