import { getDocList } from "../erpnext/client";

export interface CredentialedUser {
  email: string;
  name: string;
  department?: string;
  designation?: string;
}

let cache: { value: CredentialedUser[]; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function listCredentialedUsers(): Promise<CredentialedUser[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) return cache.value;

  const rows = await getDocList("Employee", {
    filters: JSON.stringify([["user_id", "!=", ""]]),
    fields: JSON.stringify(["employee_name", "department", "designation", "user_id"]),
    limit_page_length: 0,
  });

  const value = (rows as any[])
    .filter((r) => r.user_id)
    .map((r) => ({
      email: r.user_id as string,
      name: (r.employee_name as string) || r.user_id,
      department: r.department || undefined,
      designation: r.designation || undefined,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  cache = { value, fetchedAt: Date.now() };
  return value;
}
