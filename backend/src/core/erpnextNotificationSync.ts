import { randomUUID } from "crypto";
import { systemConnector } from "../config/system.config";
import { sessionStore } from "./sessionStore";
import { alertStore } from "./alertStore";
import { Session } from "./types";

const seen = new Map<string, Set<string>>(); // userEmail -> ToDo ids already turned into an alert

async function syncOne(session: Session): Promise<void> {
  const rows = await systemConnector.list("todo", session.credential, {
    filters: { owner: session.sub, status: "Open" },
    limit: 20,
  });

  let seenForUser = seen.get(session.sub);
  if (!seenForUser) {
    seenForUser = new Set();
    seen.set(session.sub, seenForUser);
  }

  for (const row of rows) {
    if (seenForUser.has(row.id)) continue;
    seenForUser.add(row.id);
    await alertStore.push(session.sub, {
      id: randomUUID(),
      entityKey: (row.reference_type || "record").toLowerCase().replace(/\s+/g, "_"),
      recordId: row.reference_name,
      message: `You were assigned ${row.reference_type || "a record"} ${row.reference_name}${row.description ? `: ${row.description}` : ""}`,
      createdAt: new Date().toISOString(),
    });
  }
}

/** Started once at boot - see server.ts. */
export function startErpnextNotificationPoll(intervalMs: number) {
  setInterval(() => {
    for (const session of sessionStore.getActiveSessions()) {
      syncOne(session).catch(() => {
        // one user's ERPNext call failing (expired session, transient
        // network) shouldn't block anyone else's poll cycle
      });
    }
  }, intervalMs);
}

/** Called right after login so a freshly-signed-in user sees whatever
 *  was already assigned to them immediately, not up to intervalMs later. */
export function syncNowForSession(session: Session): void {
  syncOne(session).catch(() => {});
}
