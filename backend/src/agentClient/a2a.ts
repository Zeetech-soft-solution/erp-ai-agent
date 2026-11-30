/**
 * Delegation between agents: a task to a specialist, its answer back.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import { notIncluded } from "../structure/notIncluded";

export interface AgentTask {
  agent: string;
  /** The task in plain words, written by the delegating agent. */
  task: string;
  /** The user the task runs as: every ERP call keeps their permissions. */
  user: string;
  /** Kept results the specialist may read (result handles, by name). */
  handles?: string[];
}

export interface AgentAnswer {
  agent: string;
  status: "done" | "failed";
  reply: string;
  /** Results the specialist kept, by name, for the main agent to show or use. */
  handles?: string[];
}

export interface AgentClient {
  delegate(task: AgentTask): Promise<AgentAnswer>;
  /** Several tasks at once; answers in the order given. */
  parallel(tasks: AgentTask[]): Promise<AgentAnswer[]>;
}

export function createAgentClient(_serviceUrls: Record<string, string>): AgentClient {
  return notIncluded("agentClient.createAgentClient");
}
