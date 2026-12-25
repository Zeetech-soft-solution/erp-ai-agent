import { ERPNEXT_DOCUMENT_LINKS } from "./bindings.generated";
import type { DocumentLinkMapping } from "./types";

export type { DocumentLinkMapping };

/**
 * Which earlier document each document came from (`from_lines` in a binding). ERPNext keeps
 * this on the document's lines, so it is read through the parent document with a dotted field
 * ("items.sales_order"), as the signed-in person.
 */
export const DOCUMENT_LINK_MAP: Record<string, DocumentLinkMapping[]> = ERPNEXT_DOCUMENT_LINKS;
