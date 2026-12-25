import { PROMPT_BLOCKS } from "../config/semantic/model.generated";

/** The agent's prompt blocks, written in agent/prompts/*.yaml. They ship empty: the texts are yours to write. */
const block = (name: string) => PROMPT_BLOCKS[name] || "";

export const SYSTEM_IDENTITY = block("identity");
export const CRITICAL_PRINCIPLES = block("principles");
export const TOOL_DISCOVERY = block("tool_discovery");
export const DATA_QUERY_DISCIPLINE = block("data_query_discipline");
export const AUTOFLOW_RULES = block("auto_flow");
export const DISPLAY_INSTRUCTIONS = block("display");
export const WRITE_OPERATIONS = block("write_operations");
export const SCANNED_DOCUMENT_RULES = block("scanned_documents");
export const INBOX_RULES = block("inbox");
export const REPORT_RULES = block("reports");
export const DATA_INTEGRITY = block("data_integrity");
export const ANALYTICS_RULES = block("analytics");
