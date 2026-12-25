import { MCPModule } from "../../core/types";
import { systemConnector } from "../../config/system.config";

export const paymentEntryActionsModule: MCPModule = {
  name: "payment_entry_actions",
  description: "Record payment against Sales Invoice.",
  tools: [
    {
      name: "payment_entry.create",
      description: `Record & submit payment against Sales Invoice. invoiceId + amount (omit = pay in full). Confirm details first.`,
      module: "payment_entry_actions",
      entityKey: "payment_entry",
      ruleAction: "create",
      parameters: {
        type: "object",
        properties: {
          invoiceId: { type: "string" },
          amount: { type: "number" },
        },
        required: ["invoiceId"],
      },
      handler: (args, session) => systemConnector.createPaymentEntryForInvoice(session.credential, args.invoiceId, args.amount),
    },
  ],
};
