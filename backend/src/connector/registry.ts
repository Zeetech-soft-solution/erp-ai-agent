/**
 * One connector per ERP: the ERP's own documents and fields, and what it can run.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

export interface ErpConnectorDefinition {
  id: string;
  /** Canonical record key -> the ERP's document and field names. */
  entityMap: Record<string, { doctype: string; fieldMap: Record<string, string> }>;
  /** Engine tools this ERP can run (others are withheld). */
  isToolSupported?(toolName: string): boolean;
  /** The state a new document is saved in (ERPNext: draft). */
  writesAs?: string;
}
