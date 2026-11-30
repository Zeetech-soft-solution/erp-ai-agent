/**
 * An agent as data: its name, its purpose, what it may use and its limits.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

export interface AgentDefinition {
  /** Unique name, also the delegate target ("analytics", "report", ...). */
  name: string;
  /** One line the main agent reads to choose this agent. */
  description: string;
  /** What this agent may use. */
  tools: string[];
  /** Its limit per task. */
  limit: number;
  /** The agent's own instructions: not shipped, provide your own. */
  instructions: string;
}
