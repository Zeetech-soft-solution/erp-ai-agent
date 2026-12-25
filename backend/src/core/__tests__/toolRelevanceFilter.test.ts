import { detectModules, domainsFor, selectTools } from "../toolRelevanceFilter";
import { ToolDefinition } from "../types";

const tool = (name: string, module: string): ToolDefinition => ({ name, module, description: name, handler: async () => ({}) });
const catalog = [
  tool("tools.search", "meta"),
  tool("data_table.search_schema", "utilities"),
  tool("context.search", "context"),
  tool("agent.analytics", "agents"),
  tool("customer.list", "crm"),
  tool("sales_order.list", "selling"),
  tool("sales_order.create", "selling"),
  tool("sales_invoice.get", "selling"),
  tool("item.list", "stock"),
  tool("analytics.aggregate", "utilities"),
  tool("chart.build", "utilities"),
  tool("report.generate", "utilities"),
];
const offered = (prompt: string) => selectTools(catalog, prompt).map((t) => t.name);
const ALWAYS = ["tools.search", "data_table.search_schema", "context.search", "agent.analytics"];

describe("detectModules", () => {
  it("matches a keyword at the start of a word, any case, plurals too", () => {
    expect([...detectModules("Show me Sales Orders")]).toContain("selling");
    expect([...detectModules("the unitemized list")]).not.toContain("stock");
  });

  it("domainsFor keeps the document domains only", () => {
    expect([...domainsFor("a chart of customers")]).toEqual(["crm"]);
  });
});

describe("selectTools", () => {
  it("offers the always-on tools and the read tools of the domain a request names", () => {
    expect(offered("open sales orders")).toEqual([...ALWAYS, "sales_order.list", "sales_invoice.get"]);
  });

  it("offers two domains when a request names both", () => {
    expect(offered("customers with an open invoice")).toEqual([...ALWAYS, "customer.list", "sales_order.list", "sales_invoice.get"]);
  });

  it("offers only the always-on tools when nothing matches", () => {
    expect(offered("hello there")).toEqual(ALWAYS);
  });

  it("adds the charting tools for a chart, never reports or writes", () => {
    const names = offered("a chart of sales orders");
    expect(names).toEqual(expect.arrayContaining(["analytics.aggregate", "chart.build"]));
    expect(names).not.toContain("report.generate");
    expect(names).not.toContain("sales_order.create");
  });
});
