import { MCPModule } from "../../core/types";
import { workflowActionStore } from "../../core/workflowActionStore";
import { systemConnector } from "../../config/system.config";

export const ticketsModule: MCPModule = {
  name: "tickets",
  description: "Support tickets (Issue doctype).",
  tools: [
    {
      name: "tickets.list",
      description: `List support tickets. filters: status, priority.`,
      module: "tickets",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string" },
          priority: { type: "string" },
        },
      },
      handler: async (args, session) => {
        const filters: any = {};
        if (args.status) filters.status = args.status;
        if (args.priority) filters.priority = args.priority;
        return systemConnector.list("issue", session.credential, { filters });
      },
    },
    {
      name: "tickets.resolve",
      description: `Resolve support ticket. ticketId + resolutionNote. Confirm first.`,
      module: "tickets",
      entityKey: "issue",
      ruleAction: "update",
      parameters: {
        type: "object",
        properties: {
          ticketId: { type: "string" },
          resolutionNote: { type: "string" },
        },
        required: ["ticketId", "resolutionNote"],
      },
      handler: async (args, session) => {
        const updated = await systemConnector.update("issue", session.credential, args.ticketId, { status: "Resolved" });
        const resolved = await workflowActionStore.push(session.sub, {
          module: "tickets",
          recordKey: args.ticketId,
          action: "resolve",
          detail: args.resolutionNote,
        });
        return { ok: true, issue: updated, resolved };
      },
    },
  ],
};
