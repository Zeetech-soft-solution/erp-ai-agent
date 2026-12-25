import { ToolDefinition } from "./types";
import { MODEL_KEYWORDS, MODEL_PROMPTS } from "../config/semantic/model.generated";

/** Words in a request that point to a domain or a capability, from the YAML (`keywords`). */
export const MODULE_KEYWORDS: Record<string, string[]> = MODEL_KEYWORDS;

/** Always offered: how the model finds every other tool, and how it reads data across documents. */
const ALWAYS_OFFERED = new Set([
  "tools.search",
  "data_table.list",
  "data_table.search_schema",
  "database_engine.execute_query",
]);

/** The domains and capabilities a request names, by a plain keyword match at the start of a word. */
export function detectModules(prompt: string): Set<string> {
  const lower = prompt.toLowerCase();
  return new Set(
    Object.entries(MODULE_KEYWORDS)
      .filter(([, words]) => words.some((w) => new RegExp(`\\b${w.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(lower)))
      .map(([module]) => module)
  );
}

/** The document domains a request names. The prompt assembly uses the same set, so tools and texts agree. */
export function domainsFor(prompt: string): Set<string> {
  return new Set([...detectModules(prompt)].filter((m) => m in MODEL_PROMPTS));
}

/**
 * The tools offered at one step. Small and predictable:
 *   - always: the search and data tools above, the context lookup and the specialist agents;
 *   - the read tools (.list, .get) of each domain the request names;
 *   - the two charting tools when the request asks for one.
 * Everything else (writes, reports, email, PDF ...) the model finds with tools.search, and what it
 * finds stays offered for the rest of the turn.
 */
export function selectTools(tools: ToolDefinition[], prompt: string): ToolDefinition[] {
  const domains = domainsFor(prompt);
  const wantsCharts = detectModules(prompt).has("analytics");
  return tools.filter(
    (t) =>
      ALWAYS_OFFERED.has(t.name) ||
      t.module === "context" ||
      t.module === "agents" ||
      (wantsCharts && (t.name === "analytics.aggregate" || t.name === "chart.build")) ||
      (domains.has(t.module) && /\.(list|get)$/.test(t.name))
  );
}
