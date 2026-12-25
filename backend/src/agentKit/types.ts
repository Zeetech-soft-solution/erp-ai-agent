/** A specialist agent as data. Written in agent/agents/<name>.yaml, never in code. */
export interface AgentDefinition {
  /** Unique; the main agent calls it as the tool `agent.<name>`. */
  name: string;
  title: string;
  /** One line the main agent reads to choose it. */
  purpose: string;
  /** The document groups it may read (semantic/model/menu.yaml), or "*" for all the person may read. */
  groups: string[] | "*";
  /** The sets of generic tools it may use beside its documents (agentKit/policy.ts). */
  toolboxes: Toolbox[];
  canWrite: boolean;
  /** The most model calls it may make for one task. */
  stepBudget: number;
  /** Its own instructions: yours to write. */
  instructions: string;
}

export type Toolbox = "analytics" | "reports" | "knowledge";

/** One task handed to a specialist. */
export interface DelegateTask {
  agent: string;
  /** The task in plain words, complete in itself: the specialist does not see the conversation. */
  task: string;
}

/** What comes back to the main agent. */
export interface AgentResult {
  agent: string;
  status: "done" | "failed";
  /** The specialist's answer in words. */
  summary: string;
  /** The tools it used, in order. */
  steps: string[];
  /** The results it got, for the server to show (tables, charts). Never sent back to the model as text. */
  kept: KeptResult[];
}

export interface KeptResult {
  tool: string;
  args: any;
  result: any;
}
