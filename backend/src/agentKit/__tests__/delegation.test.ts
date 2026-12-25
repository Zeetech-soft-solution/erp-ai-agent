import { bootstrapModules } from "../../bootstrap";
import { appConfig } from "../../config/app.config";
import { StaticRolePolicyProvider } from "../../config/roles.policy";
import { ContextAssembler } from "../../core/contextAssembler";
import { ReasoningEngine } from "../../core/reasoningEngine";
import type { LLMResponse, Session } from "../../core/types";
import { OpenAIProvider } from "../../providers/llm/openaiProvider";

// A question from the main agent to a specialist and back, with a scripted model and ERP.
const mockAnswers: LLMResponse[] = [];
const mockCalls: { messages: any[]; tools: string[] }[] = [];

jest.mock("../../config/system.config", () => ({
  systemConnector: {
    list: jest.fn(async () => [
      { id: "SO-1", customer: "A", status: "To Bill", total: 10 },
      { id: "SO-2", customer: "B", status: "To Bill", total: 20 },
    ]),
    count: jest.fn(async () => 2),
    getCompanyName: async () => "Test Company",
  },
}));
jest.mock("../../providers/llm/openaiProvider", () => ({
  OpenAIProvider: class {
    chat = async (messages: any[], tools: any[]) => {
      mockCalls.push({ messages: JSON.parse(JSON.stringify(messages)), tools: tools.map((t) => t.name) });
      return mockAnswers.shift();
    };
  },
}));

const session: Session = {
  sub: "testuser@example.com",
  erpnext_roles: ["Sales User"],
  allowed_tools: new StaticRolePolicyProvider().resolveAllowedTools(["Sales User"]),
  credential: { mode: "api_key" },
};
const call = (name: string, args: any): LLMResponse => ({ content: "", tool_calls: [{ id: "1", name, arguments: args }] });
const say = (content: string): LLMResponse => ({ content, tool_calls: [] });
const ask = (question: string) => new ReasoningEngine(new OpenAIProvider(), new ContextAssembler([])).run(session, question);

beforeAll(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
  appConfig.activeModules = ["analytics", "chart", "agents", "entities", "reports"]; // not what a local .env says
  bootstrapModules();
});
beforeEach(() => (mockCalls.length = 0));

it("shows the chart a specialist built, and gives the main agent only its words", async () => {
  mockAnswers.push(
    call("agent.analytics", { task: "sales orders by status, as a chart" }),
    call("chart.build", { type: "pie", title: "Orders", labels: ["To Bill"], series: [{ name: "Orders", values: [2] }] }),
    say("Two orders are to be billed."),
    say("Two orders are to be billed.")
  );
  const answer = await ask("chart of sales orders by status");
  expect(answer.type).toBe("report");
  expect(answer.html).toContain("Orders");

  const [main, specialist, , back] = mockCalls;
  expect(main.tools).toContain("agent.analytics");
  expect(specialist.tools).not.toEqual(expect.arrayContaining(["agent.analytics"]));
  expect(specialist.tools).not.toContain("sales_order.create");
  expect(JSON.parse(back.messages[back.messages.length - 1].content)).toEqual([
    { agent: "analytics", status: "done", summary: "Two orders are to be billed.", steps: ["chart.build"], results: ["chart.build"] },
  ]);
});

it("shows the rows a specialist fetched", async () => {
  mockAnswers.push(call("agent.report", { task: "the open sales orders" }), call("sales_order.list", {}), say("Two."), say("The open orders:"));
  const answer = await ask("open sales orders");
  expect(answer.data).toEqual(expect.arrayContaining([expect.objectContaining({ id: "SO-1" }), expect.objectContaining({ id: "SO-2" })]));
});
