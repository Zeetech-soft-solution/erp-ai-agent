# ERP Agent AI (Free / Self-Hosted)

A role-based AI agent for one company's ERP: free, open source, self-hosted. One server, connected directly to your own
ERP, every call made as the signed-in person.

Its purpose is to show the basic structure of a modern enterprise agent, clearly enough to learn from and to evolve into
your own automation.

The business is described once, in YAML, in a **semantic model**. The tools, the keywords that find them, the ERP mapping
and the role permissions are built from it. The engine knows no document, no ERP field and no business rule.

Four sample documents ship, bound to **ERPNext**: customer, item, sales order and sales invoice. They show the shape.
Descriptions, business rules, prompt texts and the rest of your documents are yours to write, and adding one is a YAML
file, not code.

- The semantic model: [`backend/semantic/README.md`](backend/semantic/README.md)
- Specialist agents and delegation: [`backend/agent/README.md`](backend/agent/README.md)
- Connect your server, or another system: [`docs/CONNECTORS.md`](docs/CONNECTORS.md)
- What is built and what is structure only: [`docs/SELF_HOSTED_STRUCTURE.md`](docs/SELF_HOSTED_STRUCTURE.md)
- Prompts to try: [`docs/SAMPLE_PROMPTS.md`](docs/SAMPLE_PROMPTS.md)

📘 **Guide:** [How to build an enterprise AI agent](https://noviz.in/how-to-build-enterprise-ai-agent.html) — the full architecture this agent implements: connectors, tools, permissions, tool selection, prompt layers, RAG, the analytics engine, workflows and production operations, with code from this repository.

📝 **Write-up:** [AI Agents in the Enterprise: Building Smarter ERP Dashboards with Purpose-Built Tools](https://dev.to/tajdin_k_27861e95a3d49baa/-1k1) — the architecture behind a dashboard: fetch/shape/render as three separate, composable tools instead of one model call doing everything.

## Two structures: this repository and Noviz AI

This repository is independent and stands alone: one company runs it on its own server, with its own ERP, its own
database and the language model it chooses. It needs nothing from Noviz.

Noviz AI is our hosted platform. It is shared by many companies, each a separate tenant, and has its own language model.

| | This repository | Noviz AI |
|---|---|---|
| Serves | one company | many companies, each its own tenant |
| Runs on | your server | our platform |
| Language model | any you connect | its own, Noviz LLM |
| Reaches the ERP | directly, through a connector | through an add-in inside the ERP |
| Specialist agents | in the same server | services of their own |
| Semantic model | four sample documents, yours to extend | full, for each supported ERP |

```
This repository                     Noviz AI

your people                         people of company A, B, C ...
     |                                   |
agent server                        add-in in each company's ERP
     |-- semantic model                  |
     |-- specialist agents          shared platform, one tenant per company
     |-- your language model             |-- semantic model of each ERP
     |                                   |-- specialist agent services
your ERP                                 |-- Noviz LLM
```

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
model, the engine, every module and both frontends stay as they are. The steps, with
ERPNext as the example: `docs/CONNECTORS.md`.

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
