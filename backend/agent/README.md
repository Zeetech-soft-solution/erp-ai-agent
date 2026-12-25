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

After a change: `npm run semantic:build`. Give a new agent's tool to the roles that may use it (`common_tools` in
`semantic/erpnext/manifest.yaml` gives it to all).
