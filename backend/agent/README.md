# The agent's own texts

How the agent behaves, apart from what the business is (`../semantic/`).

```
prompts/<block>.yaml      one block of the system prompt; all ship empty, the texts are yours to write
agents/<name>.yaml        one specialist agent
schema/                   both are checked against these
```

## A specialist agent

```yaml
name: analytics                       # the main agent calls it as agent.analytics
title: Analytics
purpose: "..."                        # the line the main agent reads to choose it
groups: "*"                           # document groups from semantic/model/menu.yaml, or "*"
toolboxes: [ analytics ]              # analytics, reports, knowledge
can_write: false
step_budget: 8                        # the most model calls for one task
instructions: ""                      # yours to write
```

The main agent hands a task over with `agent.<name>`, or several independent tasks at once with `agents.parallel`.

- The specialist works as the same signed-in person. Its tools are the person's own tools, narrowed to its scope; the
  gateway enforces that list on every call.
- One level: a specialist cannot hand a task to another.
- It reads. Changes stay with the main agent and the person's confirmation.
- Its answer goes back to the main agent in words. The tables and charts it fetched stay on the server and are shown
  with the answer.
- `analytics` and `reports` read across all documents, so an agent with one of them needs `groups: "*"`.

The code is `src/agentKit/`: `types.ts` the contracts, `policy.ts` the scope, `runner.ts` one task, `registry.ts` the
agents of this deployment.

## Add a new agent

An agent for the order desk, that reads only customers and sales documents:

1. Write `agents/orders.yaml`. The file name and `name` are the same.

```yaml
name: orders
title: Orders
purpose: "Open sales orders and invoices of a customer."
groups: [ customers, selling ]
toolboxes: []
can_write: false
step_budget: 6
instructions: ""
```

2. Allow it: add `agent.orders` to the roles that may use it in `semantic/erpnext/roles/`, or to `common_tools` in
   `semantic/erpnext/manifest.yaml` for every role.
3. `npm run semantic:build`, then restart the server.
4. Ask for its work, for example "What is still open for customer A?". The main agent chooses it by its `purpose`, so
   that line decides when it is used. `tools_used` in the answer shows `agent.orders`.

It needs no code. An agent for documents that are not in the model needs those documents first
(`semantic/README.md`).
