import { ERPNEXT_COMMON_TOOLS, ERPNEXT_ROLE_TOOLS } from "../../erpnext/bindings.generated";
import { StaticRolePolicyProvider } from "../roles.policy";

describe("StaticRolePolicyProvider", () => {
  const policy = new StaticRolePolicyProvider();

  it("gives a role its own tools and the common ones", () => {
    const tools = policy.resolveAllowedTools(["Stock User"]);
    expect(tools).toEqual([...ERPNEXT_ROLE_TOOLS["Stock User"], ...ERPNEXT_COMMON_TOOLS]);
    expect(tools).not.toContain("sales_order.create");
  });

  it("joins the tools of several roles, each once", () => {
    const tools = policy.resolveAllowedTools(["Sales User", "Accounts User"]);
    expect(tools).toEqual(expect.arrayContaining(["sales_order.create", "accounting.report.accounts_receivable"]));
    expect(new Set(tools).size).toBe(tools.length);
  });

  it("keeps a wildcard role a plain wildcard", () => {
    expect(policy.resolveAllowedTools(["Sales User", "System Manager"])).toEqual(["*"]);
  });

  it("gives an unknown role nothing, not even the common tools", () => {
    expect(policy.resolveAllowedTools(["Not A Role"])).toEqual([]);
  });
});
