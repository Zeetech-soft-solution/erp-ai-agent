# ERP Agent AI (Free / Self-Hosted)

A role-based AI agent for one company's ERP: free, open source, self-hosted. One server, connected directly to your own
ERP, every call made as the signed-in person.

The business is described once, in YAML, in a **semantic model**. The tools, the keywords that find them, the ERP mapping
and the role permissions are built from it. The engine knows no document, no ERP field and no business rule.

Four sample documents ship, bound to **ERPNext**: customer, item, sales order and sales invoice. They show the shape.
Descriptions, business rules, prompt texts and the rest of your documents are yours to write, and adding one is a YAML
file, not code.

- The semantic model: [`backend/semantic/README.md`](backend/semantic/README.md)
- Specialist agents and delegation: [`backend/agent/README.md`](backend/agent/README.md)
- What is built and what is structure only: [`docs/SELF_HOSTED_STRUCTURE.md`](docs/SELF_HOSTED_STRUCTURE.md)
- Prompts to try: [`docs/SAMPLE_PROMPTS.md`](docs/SAMPLE_PROMPTS.md)

## Screenshots

Agent output against an ERPNext instance with more documents and reports in its model than the sample:

| Outstanding invoice aging | Multi-chart dashboard (pie + bar + line) |
|---|---|
| ![Outstanding customer invoice aging report, listing overdue customers with amounts and days overdue](docs/screenshots/accounting-aging-report.jpg) | ![A composed sales dashboard: a pie chart of quotations by status, a bar chart of sales orders by status, and a line chart of monthly sales invoice totals, all generated from one request](docs/screenshots/pro-chart-dashboard.jpg) |

📘 **Guide:** [How to build an enterprise AI agent](https://noviz.in/how-to-build-enterprise-ai-agent.html) — the full architecture this agent implements: connectors, tools, permissions, tool selection, prompt layers, RAG, the analytics engine, workflows and production operations, with code from this repository.

📝 **Write-up:** [AI Agents in the Enterprise: Building Smarter ERP Dashboards with Purpose-Built Tools](https://dev.to/tajdin_k_27861e95a3d49baa/-1k1) — the architecture behind the dashboard screenshot: fetch/shape/render as three separate, composable tools instead of one model call doing everything.

## What's in the box

- **Core engine** (`backend/src/core/`) — ERP-agnostic. Nothing here knows the word
  "ERPNext", a doctype name, or a native field name. `gateway.ts` is the single
  role-check + business-rule + execution point for every tool call.
- **Semantic model** (`backend/semantic/`): `model/` is the business in your own names, `erpnext/` is how ERPNext stores
  it, with its roles and reports, and `company/` is your own additions. Checked and built by `npm run semantic:build`.
- **Generic factories**: each document of the model becomes its `list/get/create/update/submit` tools, each process its
  transition tools, each report a report tool.
- **Specialist agents** (`backend/agent/agents/`, `backend/src/agentKit/`): an analytics and a report agent as samples.
  The main agent hands them a task, or several at once; each works in its own narrowed scope, one level deep.
- **Hand-written tool modules** (`backend/src/modules/`) — analytics, chart,
  data-table / SQL-style query, schema discovery, tool discovery, report generation,
  document PDF, an external mailbox stub. Modules written for one document (payment entry, inbox, tickets) load only
  when the model has that document.
- **System prompt** (`backend/agent/prompts/`, `backend/src/systemPrompt/`): a thin core, the text of the domains a
  question names, and blocks attached to the tools that need them. The assembly ships; the texts ship empty.
- **Knowledge base (RAG)** (`backend/knowledge/`, `core/knowledgeStore.ts`,
  `modules/knowledge/`) — process documents chunked by section, embedded into pgvector,
  surfaced automatically as context and on demand through `knowledge.search`;
  `workflow.describe` reads the organisation's live ERPNext approval workflow (states,
  transitions, and the actions open to the signed-in user right now).
- **Python analytics engine** (`backend/analytics/`, `core/pythonAnalysis.ts`,
  `modules/trends/`) — named pandas analyses run as a child process; the sample
  `monthly_trend.py` returns KPIs, a chart and observations. Rows go to Python, never
  to the model.
- **Two React apps** (`frontend/agent`, `frontend/admin`) — the chat UI and the
  operational-settings console.
- **Per-user impersonation** — every business-data call runs on ERPNext as the actual
  logged-in person, so ERPNext's own audit trail stays correct. See
  `docs/ARCHITECTURE.md`.

## Adding your own ERP

Write `src/<system>/<system>Connector.ts` implementing `SystemConnector`, and its bindings in `semantic/<system>/`, in the
same shape as `semantic/erpnext/`. Register the connector in `config/system.config.ts` and set `SYSTEM_PROVIDER`. The
model, the engine, every module and both frontends stay as they are. `backend/src/sap/README.md` has the checklist.

## License

AGPL-3.0 (see `LICENSE`). If you run a modified version of this code as a network
service, you must make your modified source available to your users under the same
license.

## Structure

```
backend/
  semantic/    The business in YAML: model, ERPNext bindings, your own additions
  agent/       Prompt blocks and specialist agents in YAML
  tools/       The build that checks the YAML and writes the generated files
  src/         The server: engine, agents, connector, tools, routes
frontend/
  admin/       Admin console (Vite + React)
  agent/       End-user chat/agent UI (Vite + React)
docs/          Architecture, install guide, testing guide, sample prompts, training plan
```

## Getting started

```bash
cd backend && npm install && cp .env.example .env && npm run dev
cd frontend/admin && npm install && cp .env.example .env && npm run dev
cd frontend/agent && npm install && cp .env.example .env && npm run dev
```

Fill in `backend/.env` (ERPNext URL + key, LLM key, `DATABASE_URL` with pgvector,
`CREDENTIAL_ENCRYPTION_KEY`), run every file in `backend/src/db/migrations/` against
your Postgres in filename order, then `npm run dev`.

See `docs/INSTALL.md` for the full step-by-step install (including installing ERPNext
itself and backing up/restoring its data), `docs/ARCHITECTURE.md` for how the model,
modules and connectors fit together, `docs/TESTING_GUIDE.md` for the developer
quick-start, and `docs/SAMPLE_PROMPTS.md` for prompts to try once it's up.
