/** How ERPNext stores one document of the model (built from semantic/erpnext/objects/). */
export interface ErpNextEntityMapping {
  doctype: string;
  fieldMap: Record<string, string>; // our field -> ERPNext field
  childTables?: Record<string, { nativeField: string; fieldMap: Record<string, string> }>;
}

/** A field read from a document's lines: the earlier document each line came from. */
export interface DocumentLinkMapping {
  canonicalField: string;
  /** The table field on the document that holds the lines, e.g. "items". */
  parentChildField: string;
  /** The line's own field naming the earlier document. */
  nativeLinkField: string;
  targetEntity: string;
}

/** One of ERPNext's own reports (built from semantic/erpnext/reports/). */
export interface ErpNextReportMapping {
  reportName: string;
  filterFieldMap: Record<string, string>; // our filter -> ERPNext filter
  defaultFilters?: Record<string, any>;
}
