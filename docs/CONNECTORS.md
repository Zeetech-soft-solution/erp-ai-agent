# Connect a server or another system

The agent talks to one business system at a time, through a connector. ERPNext is the connector that ships, and the
example used here.

## 1. Connect your ERPNext server

In ERPNext, open the profile of the user the server will use, then **API Access → Generate Keys**. That user needs to be
able to read users and their roles. Put the address and the keys in `backend/.env`:

```bash
SYSTEM_PROVIDER=erpnext
ERPNEXT_BASE_URL=https://your-erpnext-site.example.com
ERPNEXT_API_KEY=...
ERPNEXT_API_SECRET=...
ERPNEXT_COMPANY=              # the company reports run for; empty = the first one of the site
```

Restart the server and sign in to the agent app with a user of that ERPNext. Lists and new documents run as that person,
with their own permissions. For someone with full access (System Manager), reads use the server's key.

## 2. Move to a different ERPNext server

1. Change the four `ERPNEXT_` values above to the new site and restart.
2. Everyone signs in again. Personal keys saved for the old site do not work on the new one.
3. Compare the role names: `semantic/erpnext/roles/` must use the names of the new site.
4. If the new site has renamed or custom fields, change the bindings in `semantic/erpnext/objects/`, or add your own in
   `semantic/company/`, then run `npm run semantic:build`.

## 3. Check the connection

```bash
curl -X POST http://localhost:4000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"testuser@example.com","apiKey":"...","apiSecret":"..."}'

curl -X POST http://localhost:4000/api/tools/customer.list \
  -H "Authorization: Bearer <token from the login>" -H "Content-Type: application/json" -d '{"limit":5}'
```

| What you see | Where to look |
|---|---|
| Login fails | the address, and that the user exists on this site |
| Login works, no tools | the person's roles have no file in `semantic/erpnext/roles/` |
| "Tool not allowed" | the tool is not in that person's role |
| A permission message from ERPNext | the person's own permissions in ERPNext |

## 4. Write a connector for another system

What ERPNext has, and what the new system needs:

| Part | ERPNext | Another system |
|---|---|---|
| Connector | `src/erpnext/erpnextConnector.ts` | `src/<system>/<system>Connector.ts` |
| How it stores each document | `semantic/erpnext/objects/` | `semantic/<system>/objects/` |
| Its roles and reports | `semantic/erpnext/roles/`, `reports/` | `semantic/<system>/roles/`, `reports/` |
| Address and keys | `ERPNEXT_*` in `.env` | its own values in `.env` and `config/app.config.ts` |

1. Copy `semantic/erpnext/` to `semantic/<system>/`. In each binding set `native` to the system's own object name and
   `fields` to its own field names. The names on the left, the model's, stay. Write its roles and reports.
2. In `tools/semantic/compile.js` set `ERP` to `semantic/<system>`, then run `npm run semantic:build`. The built file
   keeps its place, `src/erpnext/bindings.generated.ts`; import the bindings from there.
3. Write the connector: a class that implements `SystemConnector` (`src/core/types.ts`).

   | Group | Methods |
   |---|---|
   | Sign-in | `loginWithPassword`, `loginWithApiKey`, `getUserRoles`, `isFullAccessRole`, `getCompanyName` |
   | Documents | `list`, `get`, `create`, `update`, `submit`, `count`, `aggregate` |
   | Output | `runReport`, `getDocumentPdf` |
   | ERPNext's own actions | `createPaymentEntryForInvoice`, `replyToCommunication`, `sendCommunication`, `markNotificationRead` |
   | Optional | `describeWorkflow` |

   Every document call receives the person's credential and must run as that person. Return rows with the model's field
   names. When the system refuses, throw its own message; the agent shows it as it is. A method the system has no
   equivalent for throws an error that says so.
4. In `src/config/system.config.ts` add it to `PROVIDERS`, and set `SYSTEM_PROVIDER=<system>` in `.env`.
5. Repeat the checks of part 3.

The gateway, the question loop, the agents and the chat app stay as they are. Three things are ERPNext's own and need
their counterpart if you want them: the alerts webhook (`src/routes/webhooks.routes.ts`), the assignment alerts
(`src/core/erpnextNotificationSync.ts`) and the user list of the admin console (`src/core/credentialedUsersService.ts`).
