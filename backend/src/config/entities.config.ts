import { EntityConfig } from "../core/types";
import { MODEL_OBJECTS, MODEL_SYNONYMS } from "./semantic/model.generated";

/**
 * The documents the agent works with, from the semantic model (semantic/README.md).
 * Nothing about a document is written in code: add or change it in the YAML, then
 * `npm run semantic:build`. How the ERP stores each one is its binding (semantic/erpnext/).
 *
 * Every document can be asked by `date`: its own business date when it has one, else the
 * ERP's creation date (erpnext/entityMap.ts does the same on its side).
 */
export const ENTITY_CONFIGS: EntityConfig[] = MODEL_OBJECTS.map((o) => ({
  ...o,
  canonicalFields: o.canonicalFields.includes("date") ? o.canonicalFields : [...o.canonicalFields, "date"],
}));

/** Other names people and the model use for a document ("invoices" -> sales_invoice). */
export const ENTITY_ALIASES: Record<string, string> = MODEL_SYNONYMS;
