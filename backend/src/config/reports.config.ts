import { ReportConfig } from "../core/types";
import { ERPNEXT_REPORT_CONFIGS } from "../erpnext/bindings.generated";

/** The ERP's own named reports the agent may run (semantic/erpnext/reports/). */
export const REPORT_CONFIGS: ReportConfig[] = ERPNEXT_REPORT_CONFIGS;
