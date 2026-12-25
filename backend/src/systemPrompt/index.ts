/**
 * The system prompt of one question, put together from the YAML texts:
 *   - agent/prompts/*.yaml: how the agent behaves (always the same, so sent first);
 *   - semantic/model/domains/*.yaml: the text of each domain the question names;
 *   - the session: who asks, today's date, the company (always last).
 * A tool's own blocks (ToolDefinition.promptRules) are added when that tool is first offered.
 */
import { MODEL_PROMPTS } from "../config/semantic/model.generated";
import { domainsFor } from "../core/toolRelevanceFilter";
import { AppIdentity } from "./types";
import {
  ANALYTICS_RULES,
  AUTOFLOW_RULES,
  CRITICAL_PRINCIPLES,
  DATA_QUERY_DISCIPLINE,
  DISPLAY_INSTRUCTIONS,
  INBOX_RULES,
  SCANNED_DOCUMENT_RULES,
  SYSTEM_IDENTITY,
  TOOL_DISCOVERY,
  WRITE_OPERATIONS,
} from "./blocks";

export * from "./types";

const join = (blocks: string[]) => [...new Set(blocks.filter(Boolean))].join("\n\n");

/** Sent with every question. */
export const THIN_CORE = join([SYSTEM_IDENTITY, CRITICAL_PRINCIPLES, TOOL_DISCOVERY, DISPLAY_INSTRUCTIONS]);

/** Sent when a question names no domain. */
export const CORE_SYSTEM_PROMPT = join([
  SYSTEM_IDENTITY,
  CRITICAL_PRINCIPLES,
  TOOL_DISCOVERY,
  DATA_QUERY_DISCIPLINE,
  AUTOFLOW_RULES,
  DISPLAY_INSTRUCTIONS,
  SCANNED_DOCUMENT_RULES,
  INBOX_RULES,
]);

/** Each domain's own text; tools.search returns it with that domain's tools. */
export const MODULE_PROMPT_SECTIONS: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(MODEL_PROMPTS).map(([domain, text]) => [domain, [text]])),
  analytics: [ANALYTICS_RULES],
};

function buildUserContext(identity: AppIdentity, user: string, roles: string[]): string {
  return `CURRENT SESSION:
Today: ${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}
Company: ${identity.name}
Logged in as: ${user}
Role(s): ${roles.join(", ") || "none"}`;
}

/** Adds a block to the system message once; true when it changed anything. */
export function injectPromptBlock(messages: { role: string; content?: any }[], block: string | undefined): boolean {
  if (!block) return false;
  const sys = messages[0];
  if (sys?.role !== "system" || typeof sys.content !== "string" || sys.content.includes(block)) return false;
  sys.content = `${sys.content}\n\n${block}`;
  return true;
}

export function buildSystemPrompt(prompt: string, canWrite: boolean, identity: AppIdentity, user: string, roles: string[]): string {
  const domains = [...domainsFor(prompt)];
  return join([
    ...(domains.length ? [THIN_CORE, AUTOFLOW_RULES] : [CORE_SYSTEM_PROMPT]),
    ...(canWrite ? [WRITE_OPERATIONS] : []),
    ...domains.flatMap((d) => MODULE_PROMPT_SECTIONS[d] || []),
    buildUserContext(identity, user, roles),
  ]);
}
