# Architecture of the self-hosted agent

An AI agent for ERP that a business can trust with real work: it reasons in plain
language, works through the ERP's own documents, workflows and permissions, and never
acts outside them.

The purpose of this repository is to show the basic structure of such an agent, to learn from and to evolve into your own
automation. It is independent: one company, one server. How it differs from the hosted Noviz AI is in the `README.md`.

This page is the design of the whole agent. Most of it is built in this repository: the semantic model, the tools, the
question loop, the specialist agents, analytics, reports, the knowledge base and the log. Parts marked *structure only*
below hold the file, its role and its types; their implementation is yours to write. No prompt or rule text is included.

## Principles

1. **The ERP owns the business.** Data, rules, approvals and flows stay in the ERP. The
   agent adds no business rules of its own.
2. **The model reasons, the engine governs, the ERP decides.** Three layers with separate
   jobs; no layer does another's.
3. **Everything comes from the response.** The agent decides its next step from what the
   ERP returned (the state, the workflow, the allowed actions, or a refusal), not from
   assumptions in a prompt.
4. **Controls are code, not instructions.** Every safety control is enforced outside the
   model, so no prompt can switch it off.

## Every aspect, designed

| Aspect | Design |
|---|---|
| **Identity** | every ERP call runs as the signed-in user; the agent holds no master key and no stored ERP password |
| **Permissions** | the ERP's own role and record permissions decide every read and write; the agent never widens them |
| **Writes** | a change is proposed first and runs only after the user agrees; new documents start as drafts |
| **Approvals** | submit, approve, reject and cancel are the ERP's own workflow steps, offered exactly as the ERP reports them for this user now |
| **Multi-company** | one ERP, several companies: the user works in one at a time; reads, totals and new documents are for that company |
| **Finding the right tool** | each question starts small and loads only the tools it needs, so the context stays small however many documents the ERP has |
| **Correct numbers** | counts, sums and comparisons are computed by the ERP or the analytics engine, never estimated by the model |
| **Data minimisation** | large results stay on the server; the model works with them by name |
| **Privacy** | business data is not used to train models; files a user sends are kept only until they are used |
| **Long questions** | a question runs in short stretches and continues where it stopped, within set limits |
| **Refusals** | when the ERP refuses, its own message is shown; the agent never works around a refusal |
| **Errors** | a failed call comes back as a message the agent can explain; the chat never breaks on one call |
| **Display** | tables, cards and buttons are drawn from real results, never typed by the model |
| **Documents** | a document's comments, activity and attachments are read as the ERP shows them; additions only after the user agrees |
| **Scanned documents** | a photo or PDF is read and proposed as an ERP document; nothing is created without confirmation |
| **Specialists** | focused agents take a task, each scoped to its own tools and limits, one level deep |
| **Language** | the user asks in their own words and language; the agent answers in the same |
| **Audit** | every question, call and answer is logged with who asked and what ran |
| **Extensibility** | a new ERP is a connector; a new document is a YAML file, not code |
| **Cost** | usage is measured and capped; small tool sets and results by name keep every call short |

## How it stays controllable

| Control | What it guarantees |
|---|---|
| User permissions | every ERP call runs as the signed-in user; the ERP's own permissions decide |
| Tool exposure | only the tools this ERP, this deployment and this user's access allow are offered |
| Read / write switches | reading or writing a document type can be switched off in settings |
| Confirm before write | a change runs only after the user agrees |
| Draft first | new documents are saved as drafts; committing goes through the ERP's own workflow |
| ERP workflow | approvals, submit and cancel are the ERP's own steps |
| Question limits | every question works within set limits |
| Data minimisation | results stay on the server |
| ERP refusals | the ERP's own refusal is passed on in its own words |
| Audit trail | every question, call and answer is logged |

The control points are named in `core/controls.ts`.

## One deployment

```
ERP ── connector ── engine (main agent) ── chat UI
                       │
                       ├── semantic model   (the YAML, built into the server)
                       ├── specialist agents (in the same server)
                       └── analytics engine
```

## Loops

Three loops carry a question (`core/turn/loops.ts`):

1. **Question loop**: one step after another until the agent answers or a limit stops it.
2. **Fetch loop**: the ERP's data or a change, brought back into the same question.
3. **Delegation loop**: tasks handed to specialist agents, their answers brought back.

## Parts

| Part | Where | State |
|---|---|---|
| Semantic model | `semantic/`, `tools/semantic/`, `config/semantic/` | built, four sample documents |
| Agents and delegation | `agent/agents/`, `agentKit/`, `modules/agents/` | built, two sample agents |
| Question loop | `core/reasoningEngine.ts` | built |
| Tool selection | `core/toolRelevanceFilter.ts`, `modules/toolDiscovery/` | built |
| Business rules | `rules` in the YAML, `config/semantic/rules.ts`, `core/businessRuleEngine.ts` | built, none ship |
| Processes | `semantic/model/processes/`, `core/workflowEngine.ts` | built, none ship |
| Long questions in short stretches | `core/turn/` | structure only |
| Deep analysis | `modules/execution/` | structure only |
| Controls | `core/controls.ts` | structure only |
| Multi-company | `core/companyScope.ts` | structure only |
| Results by name | `modules/results/` | structure only |
| Earlier questions | `modules/conversationHistory/` | structure only |
| Named analyses | `modules/analyticsCatalog/` | structure only |
| Next steps and approvals | `workflow/`, `modules/documentActions/` | structure only |
| Document activity | `modules/documentActivity/` | structure only |
| Several ERPs at once | `connector/registry.ts` | structure only |

## Your own text

The prompt blocks (`agent/prompts/`), the domain texts (`semantic/model/domains/`), the agents' instructions, the
documents' descriptions and the rules ship **empty**. The files show where each text goes; the text is yours to write.
