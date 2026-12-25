import { AGENT_DEFINITIONS } from "../config/semantic/model.generated";
import type { AgentDefinition } from "./types";

/** The specialist agents of this deployment, from agent/agents/*.yaml. */
export const AGENTS: AgentDefinition[] = AGENT_DEFINITIONS;

export function agentNamed(name: string): AgentDefinition {
  const agent = AGENTS.find((a) => a.name === name);
  if (!agent) throw new Error(`No agent "${name}". The agents are: ${AGENTS.map((a) => a.name).join(", ") || "none"}.`);
  return agent;
}
