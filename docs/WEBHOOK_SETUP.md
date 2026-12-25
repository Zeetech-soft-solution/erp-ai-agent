# ERPNext webhook setup: Sales Order alerts

The webhook route (`backend/src/routes/webhooks.routes.ts`) works for any document of the model whose binding has an
`owner` field. This example uses Sales Order, whose binding (`backend/semantic/erpnext/objects/selling/sales_order.yaml`)
has it.

How to configure ERPNext to push a proactive chat alert to a sales order's owner via
`POST /api/webhooks/erpnext/:doctype` (see `backend/src/routes/webhooks.routes.ts`). Delivered to
the browser by polling `GET /api/agent/alerts` every ~15s — see `docs/TRAINING_PLAN.md`-adjacent
note in `core/alertStore.ts` for why polling was chosen over SSE/WebSocket.

## 1. Generate a webhook secret

```
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Set it as `ERPNEXT_WEBHOOK_SECRET` in the agent backend's `.env`.

## 2. Create the Webhook record in ERPNext

In ERPNext: **Settings → Integrations → Webhook → New**

| Field | Value |
|---|---|
| Doctype | `Sales Order` |
| Doc Event | `After Insert` (create a second Webhook with `On Update` if you also want update alerts) |
| Request URL | `https://<your-agent-host>/api/webhooks/erpnext/Sales%20Order` |
| Request Method | `POST` |
| Webhook Secret | the same value as `ERPNEXT_WEBHOOK_SECRET` above |
| Enabled | checked |

## 3. Webhook Data — required fields

Under **Webhook Data**, make sure at least these fieldnames are included (they're what
the binding translates into an alert):

- `name`
- `customer`
- `status`
- `owner`: who the alert is for; a document with no owner produces no alert (the webhook still returns
  `200 {ok:true, delivered:false}` so ERPNext doesn't retry it forever)

If Webhook Data is left empty, ERPNext sends the full document, which also works — the extra
fields are just ignored by `toCanonicalRow`.

## 4. Add more doctypes later

To cover another document, add `owner` (or the field that should receive the alert) to its binding's `fields`, run
`npm run semantic:build`, then repeat steps 2–3 with that doctype's
name — no code changes needed, `entityKeyForDoctype` and the webhook route are already generic.
