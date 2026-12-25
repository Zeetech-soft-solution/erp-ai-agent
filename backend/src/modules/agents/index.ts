import { AGENTS, runAgent, runAgents } from "../../agentKit";
import type { AgentResult, DelegateTask } from "../../agentKit";
import type { LLMProvider, MCPModule, ToolDefinition } from "../../core/types";

export const PARALLEL_TOOL = "agents.parallel";
const MAX_PARALLEL = 4;

/**
 * The main agent's delegation tools: one `agent.<name>` for each specialist, and
 * `agents.parallel` for independent tasks at the same time.
 */
export function buildAgentsModule(llm: LLMProvider): MCPModule {
  const task = { type: "string", description: "The whole task in plain words. The agent does not see this conversation." };
  const tools: ToolDefinition[] = AGENTS.map((a) => ({
    name: `agent.${a.name}`,
    description: a.purpose,
    module: "agents",
    parameters: { type: "object", properties: { task }, required: ["task"] },
    handler: (args, session) => runAgent({ agent: a.name, task: String(args?.task || "") }, session, llm),
  }));
  if (AGENTS.length > 1) {
    tools.push({
      name: PARALLEL_TOOL,
      description: "Several independent tasks at the same time, each to one agent.",
      module: "agents",
      parameters: {
        type: "object",
        properties: {
          tasks: {
            type: "array",
            maxItems: MAX_PARALLEL,
            items: {
              type: "object",
              properties: { agent: { type: "string", enum: AGENTS.map((a) => a.name) }, task },
              required: ["agent", "task"],
            },
          },
        },
        required: ["tasks"],
      },
      handler: async (args, session) => {
        const tasks: DelegateTask[] = Array.isArray(args?.tasks) ? args.tasks : [];
        if (!tasks.length || tasks.length > MAX_PARALLEL) throw new Error(`Give 1 to ${MAX_PARALLEL} tasks.`);
        // The person must have each agent itself, not only this tool.
        const denied = tasks.filter((t) => !session.allowed_tools.includes("*") && !session.allowed_tools.includes(`agent.${t.agent}`));
        if (denied.length) throw new Error(`Not permitted for this user's role(s): ${denied.map((t) => `agent.${t.agent}`).join(", ")}`);
        return runAgents(tasks, session, llm);
      },
    });
  }
  return { name: "agents", description: "Specialist agents the main agent hands tasks to.", tools };
}

/** The results of a delegation call, or null for any other tool. */
export function agentResults(toolName: string, result: any): AgentResult[] | null {
  if (toolName === PARALLEL_TOOL) return result as AgentResult[];
  return toolName.startsWith("agent.") ? [result as AgentResult] : null;
}
