# Sample prompts

Prompts for the four sample documents (customer, item, sales order, sales invoice) and the two sample agents. Sign in
against your own connected ERPNext (Step 3 of `docs/INSTALL.md`); the agent answers from your live data. What each person
can ask depends on their ERPNext roles: `backend/semantic/erpnext/roles/`.

The prompt texts ship empty, so how well the model chooses and phrases depends on the model you connect and the texts you
write in `backend/agent/prompts/`.

## Listing and lookup

- "Show me our customers"
- "List the items in the group [item group]"
- "Show me the open sales orders of [customer name]"
- "Get the details of sales order SAL-ORD-2026-00001" *(use an id of your own)*

## Counts and totals (computed by the ERP or the analytics engine, never by the model)

- "How many sales orders are still to be delivered?"
- "Total outstanding of all sales invoices by customer"
- "What percentage of this month's sales invoices are overdue?"
- "Chart of sales orders by status"

## Reports

- "Accounts receivable as of today"
- "Stock balance of [item]"

## Handed to a specialist

- "Compare sales invoices of this quarter with the last one, with a chart"
- "Run the sales register for last month and compare the totals by customer"

## Creating

- "Create a sales order for [customer name]: 5 of [item code], delivery next Friday"

New documents are saved as drafts in ERPNext. A rule you write on a document runs at this point.

## Not in the sample

A question about a document that is not in the model gets a plain "I have no tool for that". Add the document:
`backend/semantic/README.md`.
