# The semantic model

The business, described once, in YAML. The agent's tools, their schemas, the keywords that find them, the synonyms, the
ERP mapping and the role permissions are all built from these files. Nothing about a document is written in code.

Four sample documents ship: `customer`, `item`, `sales_order`, `sales_invoice`. They show the shape: fields, links,
status values, lines, actions. Descriptions, instructions and business rules are left out; those are yours to write.

## Three layers

| Layer | Folder | What it holds |
|---|---|---|
| Model | `model/` | The business in your own names, the same for every ERP. |
| Binding | `erpnext/` | How that ERP stores each document: its native name, fields, lines, reports and roles. |
| Company | `company/` | Your own additions: your own documents, or more fields on a document that is there. It only adds. |

```
model/
  manifest.yaml                      the domains in order, each with its documents
  menu.yaml                          document groups: the scope of an agent is written in these
  domains/<domain>.yaml              keywords that point to the domain, and its prompt text
  objects/<domain>/<object>.yaml     one document
  capabilities/<name>.yaml           keywords of a tool route that is not a document (charts, PDF ...)
  processes/<name>.yaml              a state machine on one document's status (optional)
erpnext/
  manifest.yaml                      the bindings in order, the reports, the tools every role has
  objects/<domain>/<object>.yaml     how ERPNext stores one document
  roles/<role>.yaml                  the tools of one ERPNext role
  reports/<module>.yaml              ERPNext's own reports the agent may run
company/
  manifest.yaml                      your own files, listed
schema/                              every file is checked against its schema here
```

## A document

```yaml
name: sales_order
domain: selling
description: ...                      # optional: one line, what the document is
ai_context:
  instructions: ...                   # optional: only what the model cannot tell from the names
  synonyms: [ so, sales_orders ]      # other names for it
fields:
  - id
  - customer: { links_to: customer }
  - status: { values: [ Draft, To Bill, Completed ] }
  - total: { description: ... }       # optional: only where the name is not enough
lines:
  field: items
  fields: [ item_code, qty, rate ]
actions:
  operations: [ list, get, create, update, submit ]
  create: [ customer ]                # what a create takes, beside the lines
next:
  by_status:
    Draft: { render: cards, next_steps: [ Submit ] }
rules: []
```

Each operation becomes one tool: `sales_order.list`, `sales_order.get`, `sales_order.create` and so on.

## Its binding

```yaml
object: sales_order
native: Sales Order
fields: { id: name, customer: customer, status: status, total: grand_total }
lines:
  items: { table: items, fields: { item_code: item_code, qty: qty, rate: rate } }
from_lines:                           # a field kept on the lines: the earlier document they came from
  source_quotation: { table: items, field: prevdoc_docname, links_to: quotation }
```

## Rules

A rule is checked before a create or an update reaches the ERP. The ERP still checks everything itself; write a rule
only for what your company wants on top.

```yaml
rules:
  - id: sales_order.customer_required
    action: create
    kind: required                    # each of `fields` must have a value
    fields: [ customer ]
    message: "..."
  - id: sales_order.close_needs_manager
    action: update
    kind: role                        # only one of `roles` may do it
    roles: [ Sales Manager ]
    when: { field: status, in: [ Closed ] }
    blocking: false                   # a warning beside the result, not a refusal
    message: "..."
```

## Add a document

1. `model/objects/<domain>/<name>.yaml`, and its name in `model/manifest.yaml`.
2. `erpnext/objects/<domain>/<name>.yaml`, and its path in `erpnext/manifest.yaml`.
3. Its tools in the roles that may use them: `erpnext/roles/<role>.yaml`.
4. `npm run semantic:build`.

For a document only your company has, use `company/objects/` and `company/bindings/` and list both in
`company/manifest.yaml`; steps 3 and 4 are the same.

## Build

```bash
npm run semantic:build     # checks every file, then writes the two generated files
npm run semantic:check     # fails when the generated files are not what the YAML gives (npm run build runs it)
```

The build writes `src/config/semantic/model.generated.ts` and `src/erpnext/bindings.generated.ts`. It refuses a link to a
document that is not there, a field with no binding, a role tool that does not exist, a wrong key, and it lists all
problems at once. YAML is read only at build time.
