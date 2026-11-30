# Architecture of the self-hosted agent

An AI agent for ERP that a business can trust with real work: it reasons in plain
language, works through the ERP's own documents, workflows and permissions, and never
acts outside them.

This distribution ships the **structure** of that architecture: its parts, their roles and
the contracts between them. Parts marked *structure only* contain the file, its role and
its types; the implementation, and every prompt, menu and rule text, are not included.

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
| **Specialists** | focused agents run as their own services, each scoped to its own tools and limits |
| **Language** | the user asks in their own words and language; the agent answers in the same |
| **Audit** | every question, call and answer is logged with who asked and what ran |
| **Extensibility** | a new ERP is a connector; a new document type is configuration, not code |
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
ERP (ERPNext) ── connector ── engine (main agent) ── chat UI
                                  │
                                  ├── specialist agent services (optional)
                                  └── analytics engine
```

## Loops

Three loops carry a question (`core/turn/loops.ts`):

1. **Question loop**: one step after another until the agent answers or a limit stops it.
2. **Fetch loop**: the ERP's data or a change, brought back into the same question.
3. **Delegation loop**: tasks handed to specialist agents, their answers brought back.

## Parts

| Part | Folder |
|---|---|
| Agents and delegation | `agentKit/`, `agentClient/`, `modules/agents/` |
| Deep analysis | `modules/execution/` |
| Question steps and loops | `core/turn/` |
| Controls | `core/controls.ts` |
| Multi-company | `core/companyScope.ts` |
| Results | `modules/results/` |
| Earlier questions | `modules/conversationHistory/` |
| Named analyses | `modules/analyticsCatalog/` |
| Next steps and approvals | `workflow/`, `modules/documentActions/` |
| Document activity | `modules/documentActivity/` |
| Connector | `connector/registry.ts` |
| Menu | `config/toolGroups.ts`, `systemPrompt/moduleMenu.ts` |

## Your own text

The system prompt files, the menu, agent instructions, hints and rule blocks ship
**empty**. The file names show where each piece of text goes; the text is yours to write.
