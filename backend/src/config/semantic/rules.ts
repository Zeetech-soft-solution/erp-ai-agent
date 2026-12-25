import type { BusinessRule, RuleSet, Session } from "../../core/types";

/** A business rule as written in the YAML (semantic/model/objects/<domain>/<object>.yaml, "rules"). */
export interface ModelRule {
  entityKey: string;
  id: string;
  action: "create" | "update";
  /** required: each of `fields` must have a value. role: only one of `roles` may do it. */
  kind: "required" | "role";
  fields?: string[];
  roles?: string[];
  /** The rule applies only when this field is being set to one of these values. */
  when?: { field: string; in: string[] };
  /** false = a warning beside the result, not a refusal. */
  blocking?: boolean;
  message: string;
}

const isEmpty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

function isBroken(rule: ModelRule, args: Record<string, any>, session: Session): boolean {
  // An update carries its values under "fields"; a create carries them directly.
  const values: Record<string, any> = rule.action === "update" ? args.fields || {} : args;
  if (rule.when && !rule.when.in.includes(String(values[rule.when.field]))) return false;
  if (rule.kind === "role") return !(rule.roles || []).some((r) => session.erpnext_roles.includes(r));
  // An update names only what it changes: a field it leaves out keeps its value in the ERP.
  return (rule.fields || []).some((f) => (rule.action === "create" || f in values) && isEmpty(values[f]));
}

/** The YAML rules as the rule sets core/businessRuleEngine.ts runs before a create or an update. */
export function toRuleSets(rules: ModelRule[]): RuleSet[] {
  const sets = new Map<string, BusinessRule[]>();
  for (const rule of rules) {
    const list = sets.get(rule.entityKey) || [];
    list.push({
      id: rule.id,
      action: rule.action,
      check: (args, session) =>
        isBroken(rule, args, session) ? { ruleId: rule.id, message: rule.message, blocking: rule.blocking !== false } : null,
    });
    sets.set(rule.entityKey, list);
  }
  return [...sets].map(([entityKey, list]) => ({ entityKey, rules: list }));
}
