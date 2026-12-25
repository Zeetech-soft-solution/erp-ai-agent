import { RolePolicyProvider } from "../core/types";
import { ERPNEXT_COMMON_TOOLS, ERPNEXT_ROLE_TOOLS } from "../erpnext/bindings.generated";

/**
 * Which tools each ERP role may use, from semantic/erpnext/roles/. Role names must match the
 * ERP's own; a role with no file gets nothing. This decides only what the agent offers: every
 * call still runs as the signed-in person, so the ERP's own permissions decide on the data.
 */
export class StaticRolePolicyProvider implements RolePolicyProvider {
  resolveAllowedTools(roles: string[]): string[] {
    const set = new Set<string>();
    for (const role of roles) {
      const tools = ERPNEXT_ROLE_TOOLS[role];
      if (!tools) continue;
      if (tools.includes("*")) return ["*"];
      for (const t of [...tools, ...ERPNEXT_COMMON_TOOLS]) set.add(t);
    }
    return Array.from(set);
  }
}
