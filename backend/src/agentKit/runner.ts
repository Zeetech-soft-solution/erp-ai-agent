import { callTool, listAllowedTools } from "../core/gateway";
import type { LLMMessage, LLMProvider, Session } from "../core/types";
import { toolsFor } from "./policy";
import { agentNamed } from "./registry";
import type { AgentResult, DelegateTask, KeptResult } from "./types";

/** The most characters of one tool result a specialist reads; the whole result is still kept for the answer. */
const MAX_RESULT_CHARS = 12_000;
/** A specialist's time for one task, inside the main agent's own limit for a question. */
const MAX_TASK_MS = 45_000;

const failed = (agent: string, summary: string, steps: string[] = [], kept: KeptResult[] = []): AgentResult => ({ agent, status: "failed", summary, steps, kept });

/**
 * Runs one task with one specialist: its own short conversation with the model, its own scope,
 * as the same signed-in person. Every tool call goes through the gateway like any other, with the
 * narrowed tool list, so the scope is enforced and not only described.
 */
export async function runAgent(task: DelegateTask, session: Session, llm: LLMProvider): Promise<AgentResult> {
  const agent = agentNamed(task.agent);
  const tools = toolsFor(agent, listAllowedTools(session));
  if (!tools.some((t) => t.name !== "tools.search")) return failed(agent.name, "This person's access has no tool this agent works with.");
  const scoped: Session = { ...session, allowed_tools: tools.map((t) => t.name) };

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const messages: LLMMessage[] = [
    { role: "system", content: [agent.instructions, `Agent: ${agent.title}. ${agent.purpose}`, `Today: ${today}`].filter(Boolean).join("\n\n") },
    { role: "user", content: task.task },
  ];
  const steps: string[] = [];
  const kept: KeptResult[] = [];
  const startedAt = Date.now();

  for (let step = 0; step < agent.stepBudget; step++) {
    if (Date.now() - startedAt > MAX_TASK_MS) return failed(agent.name, "The task took too long.", steps, kept);
    const answer = await llm.chat(messages, tools);
    if (!answer.tool_calls.length) return { agent: agent.name, status: "done", summary: answer.content || "", steps, kept };

    messages.push({ role: "assistant", content: answer.content || "", tool_calls: answer.tool_calls });
    for (const call of answer.tool_calls) {
      steps.push(call.name);
      let content: string;
      try {
        const result = await callTool(scoped, call.name, call.arguments);
        if (call.name !== "tools.search") kept.push({ tool: call.name, args: call.arguments, result });
        const text = JSON.stringify(result) ?? "null";
        content = text.length > MAX_RESULT_CHARS ? `${text.slice(0, MAX_RESULT_CHARS)} ... (cut here; ask for fewer rows or an aggregate)` : text;
      } catch (err) {
        // The ERP's own refusal, in its own words: the model decides what to do with it.
        content = JSON.stringify({ error: err instanceof Error ? err.message : "Tool execution failed" });
      }
      messages.push({ role: "tool", content, tool_call_id: call.id, name: call.name });
    }
  }
  return failed(agent.name, "The task was not finished within the agent's steps.", steps, kept);
}

/** Independent tasks at the same time; the answers in the order given. One failing never stops the others. */
export function runAgents(tasks: DelegateTask[], session: Session, llm: LLMProvider): Promise<AgentResult[]> {
  return Promise.all(tasks.map((t) => runAgent(t, session, llm).catch((err) => failed(t.agent, err instanceof Error ? err.message : "The agent failed."))));
}
