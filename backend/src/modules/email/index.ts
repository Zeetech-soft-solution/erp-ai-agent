import { MCPModule } from "../../core/types";
import { mailboxConnector } from "../../providers/mail/stubMailboxConnector";
import { businessEmailStore } from "../../core/businessEmailStore";

export const emailModule: MCPModule = {
  name: "email",
  description: "Read, draft, and send email (external MCP)",
  tools: [
    {
      name: "email.list",
      description: "List recent emails for the current user",
      module: "email",
      parameters: { type: "object", properties: { folder: { type: "string" } } },
      handler: async (_args, session) => ({ emails: await businessEmailStore.list(session.sub, "email") }),
    },
    {
      name: "email.draft",
      description: "Draft an email reply without sending it",
      module: "email",
      parameters: { type: "object", properties: { to: { type: "string" }, subject: { type: "string" }, body: { type: "string" } } },
      handler: async (args) => ({ note: "drafting not yet implemented", draft: args }),
    },
    {
      name: "email.send",
      description: "Send an email — only call this after the user has confirmed the drafted reply's content",
      module: "email",
      parameters: {
        type: "object",
        properties: {
          to: { type: "string", description: "Recipient email address" },
          subject: { type: "string" },
          body: { type: "string" },
        },
        required: ["to", "subject", "body"],
      },
      handler: async (args, session) => {
        const sent = await mailboxConnector.send(session.sub, { to: args.to, subject: args.subject, body: args.body });
        return { ok: true, sent };
      },
    },
  ],
};
