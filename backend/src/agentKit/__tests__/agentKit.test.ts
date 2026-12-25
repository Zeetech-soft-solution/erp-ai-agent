import { moduleRegistry } from "../../core/moduleRegistry";
import type { LLMProvider, LLMResponse, Session, ToolDefinition } from "../../core/types";
import { buildAgentsModule } from "../../modules/agents";
import { agentNamed, AGENTS, runAgent, toolsFor } from "../index";
import type { AgentDefinition } from "../types";

const calls: string[] = [];
const tool = (name: string, module = "x"): ToolDefinition => ({
  name,
  module,
  description: name,
  handler: async () => {
    calls.push(name);
    return { from: name };
  },
});
const NAMES = ["tools.search", "customer.list", "sales_order.list", "sales_order.create", "analytics.aggregate", "accounting.report.sales_register", "email.send"];
const catalog = [...NAMES.map((n) => tool(n)), tool("agent.analytics", "agents")];
const session = (allowed: string[]): Session => ({ sub: "testuser@example.com", erpnext_roles: ["Sales User"], allowed_tools: allowed, credential: { mode: "api_key" } });
const llm = (...answers: LLMResponse[]): LLMProvider => ({ chat: jest.fn(async () => answers.shift() || { content: "", tool_calls: [] }) });
const names = (tools: ToolDefinition[]) => tools.map((t) => t.name);

beforeAll(() => moduleRegistry.register({ name: "test", description: "", tools: catalog }));
beforeEach(() => (calls.length = 0));

describe("toolsFor (an agent's scope)", () => {
  const agent: AgentDefinition = { name: "x", title: "X", purpose: "x", groups: "*", toolboxes: ["analytics"], canWrite: false, stepBudget: 3, instructions: "" };

  it("gives reads and its toolboxes; never writes, other toolboxes or agents", () => {
    expect(names(toolsFor(agent, catalog))).toEqual(["tools.search", "customer.list", "sales_order.list", "analytics.aggregate"]);
  });

  it("keeps an agent with groups to the documents of those groups", () => {
    expect(names(toolsFor({ ...agent, groups: ["customers"], toolboxes: [] }, catalog))).toEqual(["tools.search", "customer.list"]);
  });

  it("only ever narrows the person's own tools", () => {
    expect(names(toolsFor(agent, [catalog[1]]))).toEqual(["customer.list"]);
  });
});

describe("runAgent", () => {
  it("runs the tools, answers in words and keeps the results for the server", async () => {
    const model = llm({ content: "", tool_calls: [{ id: "1", name: "sales_order.list", arguments: { limit: 5 } }] }, { content: "Five orders.", tool_calls: [] });
    const result = await runAgent({ agent: "analytics", task: "orders" }, session(["sales_order.list"]), model);
    expect(result).toEqual({
      agent: "analytics",
      status: "done",
      summary: "Five orders.",
      steps: ["sales_order.list"],
      kept: [{ tool: "sales_order.list", args: { limit: 5 }, result: { from: "sales_order.list" } }],
    });
  });

  it("refuses a tool outside its scope even when the model asks for it and the person has it", async () => {
    const model = llm({ content: "", tool_calls: [{ id: "1", name: "sales_order.create", arguments: {} }] }, { content: "Refused.", tool_calls: [] });
    const result = await runAgent({ agent: "analytics", task: "make an order" }, session(["*"]), model);
    expect(calls).toEqual([]);
    expect(result.kept).toEqual([]);
  });

  it("stops at its step budget", async () => {
    const again: LLMResponse = { content: "", tool_calls: [{ id: "1", name: "customer.list", arguments: {} }] };
    const model: LLMProvider = { chat: jest.fn(async () => again) };
    const result = await runAgent({ agent: "analytics", task: "loop" }, session(["*"]), model);
    expect(result.status).toBe("failed");
    expect(model.chat).toHaveBeenCalledTimes(agentNamed("analytics").stepBudget);
  });

  it("fails without a model call when the person has none of its tools", async () => {
    const model = llm();
    expect((await runAgent({ agent: "analytics", task: "x" }, session(["email.send"]), model)).status).toBe("failed");
    expect(model.chat).not.toHaveBeenCalled();
  });
});

describe("the delegation tools", () => {
  it("has one tool for each agent and one for parallel tasks", () => {
    expect(names(buildAgentsModule(llm()).tools)).toEqual([...AGENTS.map((a) => `agent.${a.name}`), "agents.parallel"]);
  });

  it("runs parallel tasks and answers in the order given, a failing one included", async () => {
    const parallel = buildAgentsModule({ chat: async () => ({ content: "ok", tool_calls: [] }) }).tools.find((t) => t.name === "agents.parallel")!;
    const out = (await parallel.handler({ tasks: [{ agent: "report", task: "a" }, { agent: "nobody", task: "b" }] }, session(["*"]))) as any[];
    expect(out.map((r) => r.status)).toEqual(["done", "failed"]);
  });

  it("refuses a parallel task for an agent the person does not have", async () => {
    const parallel = buildAgentsModule(llm()).tools.find((t) => t.name === "agents.parallel")!;
    await expect(parallel.handler({ tasks: [{ agent: "report", task: "a" }] }, session(["agents.parallel", "agent.analytics"]))).rejects.toThrow(/agent.report/);
  });
});
