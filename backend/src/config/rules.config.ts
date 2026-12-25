import { RuleSet } from "../core/types";
import { MODEL_RULES } from "./semantic/model.generated";
import { toRuleSets } from "./semantic/rules";

/** Your business rules, checked before a create or an update reaches the ERP. Written in the YAML; none ship. */
export const RULE_CONFIGS: RuleSet[] = toRuleSets(MODEL_RULES);
