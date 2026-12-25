import { MCPModule } from "../../core/types";
import { systemConnector } from "../../config/system.config";
import { INBOX_RULES } from "../../systemPrompt/blocks";

export const inboxActionsModule: MCPModule = {
  name: "inbox_actions",
  description: "Email & notifications.",
  tools: [
    {
      name: "communication.reply",
      description: `Reply to email. communicationId + replyBody. attachPrintFormat optional.`,
      module: "utilities",
      promptRules: [INBOX_RULES],
      entityKey: "communication",
      ruleAction: "create",
      parameters: {
        type: "object",
        properties: { communicationId: { type: "string" }, replyBody: { type: "string" }, attachPrintFormat: { type: "string" } },
        required: ["communicationId", "replyBody"],
      },
      handler: (args, session) =>
        systemConnector.replyToCommunication(session.credential, {
          communicationId: args.communicationId,
          replyBody: args.replyBody,
          attachPrintFormat: args.attachPrintFormat,
        }),
    },
    {
      name: "communication.send",
      description: `Send new email. recipients + subject + body.`,
      module: "utilities",
      promptRules: [INBOX_RULES],
      entityKey: "communication",
      ruleAction: "create",
      parameters: {
        type: "object",
        properties: { recipients: { type: "string" }, subject: { type: "string" }, body: { type: "string" } },
        required: ["recipients", "subject", "body"],
      },
      handler: (args, session) =>
        systemConnector.sendCommunication(session.credential, {
          recipients: args.recipients,
          subject: args.subject,
          body: args.body,
        }),
    },
    {
      name: "notification_log.mark_read",
      description: `Mark notification read. notificationId.`,
      module: "utilities",
      promptRules: [INBOX_RULES],
      entityKey: "notification_log",
      ruleAction: "update",
      parameters: {
        type: "object",
        properties: { notificationId: { type: "string" } },
        required: ["notificationId"],
      },
      handler: (args, session) => systemConnector.markNotificationRead(session.credential, args.notificationId),
    },
  ],
};
