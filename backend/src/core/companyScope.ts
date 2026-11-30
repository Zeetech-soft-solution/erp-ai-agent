/**
 * Multi-company: the company a user works in.
 *
 * Structure only: the role and the contract of this part. The implementation is not
 * included in this distribution; build your own behind these types (see docs/SELF_HOSTED_STRUCTURE.md).
 */
import { notIncluded } from "../structure/notIncluded";

export interface CompanyChoice {
  /** The companies the ERP lets this user see, by name (the ERP's own permissions). */
  companies: string[];
  /** The company the chat starts in: the site's default when the user may work in it, else the first. */
  selected: string;
}

/** The companies this user may work in, and the one to start with. */
export async function userCompanies(_user: string): Promise<CompanyChoice> {
  return notIncluded("companyScope.userCompanies");
}

/** A read's filters for the selected company (only on documents that belong to a company). */
export function withCompanyFilter(_doctype: string, _filters: unknown, _company: string): unknown {
  return notIncluded("companyScope.withCompanyFilter");
}
