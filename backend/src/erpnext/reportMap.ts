import { ERPNEXT_REPORTS } from "./bindings.generated";
import type { ErpNextReportMapping } from "./types";

export type { ErpNextReportMapping };

/** ERPNext's own reports by our key. The company filter is added by the connector. */
export const ERPNEXT_REPORT_MAP: Record<string, ErpNextReportMapping> = ERPNEXT_REPORTS;
