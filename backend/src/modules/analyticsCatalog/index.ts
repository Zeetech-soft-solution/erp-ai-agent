/**
 * Named analyses.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */

export interface AnalysisEntry {
  key: string;
  title: string;
  module: string;
}

/** The catalogue. Empty here: add your own analyses. */
export const ANALYSIS_CATALOG: AnalysisEntry[] = [];
