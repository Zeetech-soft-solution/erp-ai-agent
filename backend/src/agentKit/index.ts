/**
 * The agents of a deployment.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import type { AgentDefinition } from "./agentDefinition";

export type { AgentDefinition } from "./agentDefinition";

/** The registered agents. Empty here: add your own definitions. */
export const AGENTS: AgentDefinition[] = [];

export function agentNamed(name: string): AgentDefinition | undefined {
  return AGENTS.find((a) => a.name === name);
}
