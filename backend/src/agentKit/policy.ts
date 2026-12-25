import { ENTITY_CONFIGS } from "../config/entities.config";
import { MODEL_GROUPS } from "../config/semantic/model.generated";
import type { ToolDefinition } from "../core/types";
import type { AgentDefinition, Toolbox } from "./types";

const TOOLBOXES: Record<Toolbox, (tool: string) => boolean> = {
  analytics: (t) => t.startsWith("analytics.") || t === "chart.build" || t.startsWith("data_table.") || t === "database_engine.execute_query",
  reports: (t) => t.includes(".report.") || t === "report.generate",
  knowledge: (t) => t === "knowledge.search" || t === "workflow.describe",
};

const documentOf = new Map(ENTITY_CONFIGS.map((c) => [c.toolPrefix, c.entityKey]));

/**
 * What a specialist may use for one task: the person's own tools, narrowed to the agent's scope.
 * It can only take away, never add:
 *   - no agent tools, so a specialist never delegates further (one level);
 *   - a document's tools only when the document is in the agent's groups;
 *   - no create, update or submit unless the agent may write;
 *   - other tools only from its toolboxes.
 */
export function toolsFor(agent: AgentDefinition, personsTools: ToolDefinition[]): ToolDefinition[] {
  const documents = agent.groups === "*" ? null : new Set(agent.groups.flatMap((g) => MODEL_GROUPS[g] || []));
  return personsTools.filter((t) => {
    if (t.module === "agents") return false;
    if (t.name === "tools.search") return true;
    const document = documentOf.get(t.name.split(".")[0]);
    if (document) return (!documents || documents.has(document)) && (agent.canWrite || /\.(list|get)$/.test(t.name));
    return agent.toolboxes.some((box) => TOOLBOXES[box](t.name));
  });
}
