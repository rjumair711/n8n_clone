# RXJ – AI Workflow Automation Platform

RXJ is a modern AI-native workflow automation platform inspired by tools like n8n, Zapier, and Make.com. It enables users to visually build, automate, and execute workflows using AI models, APIs, messaging systems, productivity tools, webhooks, and realtime execution pipelines.

The platform is designed as a scalable SaaS product with:

* visual workflow automation
* AI-first architecture
* realtime execution monitoring
* secure credential management
* multi-plan subscription system
* usage-based monetization
* onboarding and billing experience
* a public API for running workflows from your own code

---

# 🚀 Features

## 🎨 Visual Workflow Builder

* Drag-and-drop workflow editor powered by React Flow
* Dynamic node-based architecture
* Realtime node execution indicators
* Zoom, pan, and edge connection support
* Topological dependency resolution
* Shared execution context between nodes
* Modular execution engine
* Per-node error handling from the node toolbar: On Error (Stop / Continue), Retry On Fail, Execute Once
* Build with AI: describe a workflow, or a change to the one on the canvas, and a model builds it (see "Build with AI")

---

# ⚡ Workflow Execution Engine

* Branch-aware execution: only connections activated by IF / Switch / Filter / Text Classifier are followed
* Loops that run a sub-flow once per list item
* Per-item execution after list nodes (see below)
* Sub-workflows: one workflow can call another and use its result
* Error handling: Retry On Fail, Continue on error, Error Trigger, Stop and Error
* Wait node: pause a run for a time, until a date, or until its resume URL is called (see "Waiting executions")
* Human approval: AI Agent tools that wait for a person's Approve or Reject, and a Send and Wait for Approval node
* Hosted forms: a Form Trigger with its own public page, multi-step forms with the Form node, and a Wait node that resumes on a form
* Website chat widget: a public Chat Trigger with an embed snippet, a hosted chat page, per-visitor memory and a handoff to a person
* OCR and vision: an Analyze Image / Document node that reads images and PDFs, scanned ones too, with a vision model
* Web Search and Read Web Page nodes, usable as AI Agent tools
* Browser node: a real Chrome reads pages that need JavaScript, takes screenshots, and clicks, types and submits forms
* Audio: Transcribe Audio and Text to Speech nodes, and voice messages from the Telegram and WhatsApp triggers
* Inngest background execution system
* Dynamic time-based execution engine via an automated Background Ticker (`* * * * *` clock matching system)
* Shared execution context
* Dynamic `{{variable}}` interpolation using Handlebars, plus n8n-style `{{ $json.field }}` expressions
* Execution persistence in PostgreSQL
* Realtime execution updates
* Retry handling and failure propagation
* Waiting executions can be cancelled

## Waiting executions

The **Wait** node pauses a run and continues it later. While it is paused nothing runs and no request is held open: the pause is an Inngest `step.sleepUntil` or `step.waitForEvent`, and the execution has the status **Waiting**.

| Resume | The run continues |
| ------ | ----------------- |
| After Time Interval | after an amount of seconds, minutes, hours or days |
| At Specified Time | at a date and time (ISO, e.g. `2026-12-24T09:00:00Z`; no time zone means UTC). A time in the past does not wait |
| On Webhook Call | when the execution's resume URL is called (GET, POST, PUT or PATCH) |
| On Form Submitted | when the form at `{{execution.formUrl}}` is submitted (see "Forms"). The answers are at `{{wait.form.<field>}}` |

* **Resume URL.** Every execution has its own: `<app>/api/webhooks/wait/<executionId>/<token>`. The token is an HMAC of the execution id made with `ENCRYPTION_KEY`, so the URL cannot be guessed and nothing is stored for it. It is available from the first node on as `{{execution.resumeUrl}}` (or `{{ $execution.resumeUrl }}`), so a node before the Wait node can send it out, for example as an approval link in an email. Whoever has the URL can continue that one execution, so send it only to who should decide.
* **What the call sent** is under the Wait node's variable (default `wait`): `{{wait.body}}`, `{{wait.query}}`, `{{wait.headers}}`, `{{wait.method}}`, and `{{wait.resumedBy}}` (`webhook`, `timeout` or `timer`).
* **Timeout.** On Webhook Call takes an optional timeout and what to do when nobody called in time: **Continue the workflow** (`{{wait.timedOut}}` is true) or **Fail the workflow**. Without a timeout it waits the longest the server allows.
* **Longest wait.** 7 days, which is the most Inngest's free plan can sleep. Set `WAIT_MAX_DAYS` on a plan that allows more.
* **Cancel.** A waiting execution has a **Cancel** button on its page. It is marked Failed with "Cancelled by the user while it was waiting", the Inngest run is stopped, and the nodes after the Wait node never run. The page also shows when the wait ends and, for On Webhook Call, the resume URL.
* The resume URL answers `409` while the execution is not waiting for a call (it has not reached the Wait node yet, was already resumed, or has finished) and `404` for a wrong token. One URL serves every Wait node of the execution, one call per wait.
* The token is replaced by `[REDACTED]` in stored node input and output, and "All Workflow Data" webhook responses leave the URL out.
* A link opened by a mail scanner or a link preview counts as a call. For approvals that matter, link to a page or form that sends a POST instead.
* Waiting executions are not removed by the retention cleanup, cannot be run again until they finish or are cancelled, and a Wait node cannot be an AI Agent tool. After a list node the Wait node pauses once for the whole list.

### Send and Wait for Approval

The **Send and Wait for Approval** node asks a person a yes/no question in a normal workflow and pauses until they answer. It sends a title and optional details with the same signed, single-use, expiring Approve / Reject links as the AI Agent's tool approvals (see "Human approval for tools"), through the same channels: the app's **Approvals** page, email, Slack, Telegram or WhatsApp.

* The run continues through the **Approved** or the **Rejected** output. Later nodes can also read `{{approval.approved}}`, `{{approval.decision}}` (`approved`, `rejected` or `expired`), `{{approval.timedOut}}` and `{{approval.decidedVia}}` (`link` or `app`).
* **Timeout** (default 24 hours, at most the longest wait) and **When Nobody Answers**: continue through Rejected, or fail the workflow.
* While it waits the execution is **Waiting** and can be cancelled. After a list node it asks once for the whole list.
* **Approve with edits.** **Editable Fields** (optional) names text the approver may change before approving, one `name: value` per line, for example `subject: {{draft.subject}}` and `body: {{draft.body}}`. Names are letters, digits and `_`, starting with a letter; at most 10 fields of up to 10,000 characters. The lines are split before the values are filled in, so a value may have colons or several lines.
  * The values are filled in when the request is made and stored with it (`ApprovalRequest.fields`). The email, Slack, Telegram and WhatsApp messages show them, escaped, with "You can change these before approving". The **Approve** link's page and the **Approvals** page show each in a text box, filled in; the **Reject** page shows them read-only.
  * Approving saves only what was changed (`ApprovalRequest.edits`), kept to the request's own fields: other names, non-text values and anything on a Reject are ignored, and a value over the limit is refused with nothing saved.
  * Later nodes read the final text at `{{approval.fields.<name>}}`: the approver's where they changed it, the filled-in value otherwise. `{{approval.edited}}` is true when anything was changed. After a reject or expiry `fields` holds the filled-in values and `edited` is false. Nodes without Editable Fields have neither, as before.
  * What the approver types is data: it is inserted into later nodes as text and never evaluated as a `{{template}}`.
  * Not built: editing an AI Agent tool's arguments before approving, and one approval per item after a list node.

## Forms

A workflow can have its own form: a public page hosted by the app, no sign-in needed.

* **Form Trigger.** Its settings show the **Form URL**, `<app>/forms/<id>` (the id is the trigger node's). The page works while the workflow is active. A submission starts the workflow with the answers at `{{form.<field>}}` and `{{formMeta.submittedAt}}`.
* **Fields:** Text, Email, Number, Dropdown, Date, File Upload and Checkbox, each with a label and a Required switch. A field's value is read by a name made from its label (`Your name` becomes `{{form.your_name}}`); the settings show it under each field.
* **Title, description, button label**, and **After Submit**: show a thank-you message, or redirect to a URL (http or https only).
* **Form node:** the next page of a multi-step form. Place it anywhere after the Form Trigger. When the run reaches it, the person who is filling in the form is shown that page next, and the workflow waits for it (the same Inngest wait-for-event as the Wait node: the execution is **Waiting**, and can be cancelled). Its title, description and messages can use earlier answers, for example `Hello {{form.your_name}}`. The answers are at `{{formPage.<field>}}`. The form ends with the After Submit setting of the last page that was submitted.
* **Wait node, On Form Submitted:** pauses a run of any workflow until a form is filled in. Send the link `{{execution.formUrl}}` from an earlier node (an email, a chat message). It is different for every execution, cannot be guessed, and is not the resume URL. The execution's page shows it while the run waits.
* **Uploaded files** are stored like every other workflow file: the same size limit per file (`MAX_FILE_SIZE_MB`), counted against the workflow owner's storage (`MAX_USER_STORAGE_MB`), removed after `FILE_RETENTION_DAYS`, and only ever downloaded as attachments. The value of a file field is a file variable: use `form.cv` in an email's Attachments, in Extract from File, and so on. Nothing is stored when the submission is not valid.
* **Checked on the server:** required fields, email and date formats, numbers, that a dropdown value is one of its options, and file sizes. Only the form's own fields are read; anything else that is sent is ignored.
* **Rate limit:** 30 submissions per minute per form (`FORM_RATE_LIMIT_PER_MINUTE`), counted before anything else is done.
* **CAPTCHA (optional):** the Form Trigger's "Require a CAPTCHA" switch adds a Cloudflare Turnstile check, verified on the server before any file is stored. It needs `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`; without both keys the form works without the check.
* A page of a running execution can be submitted once. A timeout on the Form node (default 1 hour) decides how long the page stays open, and whether the workflow fails or continues when nobody submits it.
* Limits: a form has at most 30 fields; a workflow that is switched off shows "This form is not available"; after a submission the page waits up to a minute for a next page before it shows the thank-you message.

## Per-item execution

Like n8n, nodes run once per item after a list node.

* **Where it starts:** Split Out, Sort, Limit, Remove Duplicates, Summarize, RSS Read, Extract from File (CSV rows), or a Merge that combines lists send their list onward as items.
* **What happens next:** every following node runs once per item. The item is `{{item}}` or `{{ $json }}`, for example `{{item.name}}` or `{{ $json.name }}`.
* **Routing:** IF, Filter, Switch and Text Classifier decide per item, so both IF branches can run, each with its own items.
* **Paired data:** a later node's reference to an earlier node's variable gives the result for the same item.
* **Where it ends:** an Aggregate, Loop or Convert to File node. After it, nodes run once again and each per-item node's variable holds `{ items, count }`.
* **Execute Once** (node toolbar) runs a node for the first item only.

Without a list node nothing changes: every node runs once. An HTTP Request or Code node that returns a list does not split into items by itself; add a Split Out after it. At most 100 items can reach one node (`MAX_ITEMS_PER_NODE`).

## Expressions

Both syntaxes work in every node field, side by side.

| Syntax | Meaning |
| ------ | ------- |
| `{{webhook.body.name}}` | A workflow variable (Handlebars) |
| `{{json myApiCall}}` | An object or list as JSON |
| `{{ $json.webhook.body.name }}` | The same variable, n8n style. Inside a list, `$json` is the current item |
| `{{ $json.price * $json.quantity }}` | Any JavaScript expression, run in a sandbox |
| `{{ $('myApiCall').item.json.id }}` | Another node's result, by its variable name |
| `{{ $now }}`, `{{ $today }}`, `{{ $itemIndex }}` | Current time, start of today, position in the list |
| `{{$fromAI "city" "The city"}}` / `{{ $fromAI('city') }}` | A value the AI Agent fills in when the node is its tool |
| `{{shellQuote webhook.body.name}}` | A value made safe to put into an SSH command |

Differences from n8n: `$json` is the whole set of workflow variables (not the previous node's output) unless the node is running for an item; `$('name')` looks up a variable name; `$now` is a plain date with `toISO()`, not a Luxon object.

**How values are inserted.** A value arrives as it is (`O'Brien & Sons`, not `O&#x27;Brien &amp; Sons`), except where the format it goes into needs escaping:

| Where | What happens to `{{values}}` |
| ----- | ---------------------------- |
| AI prompts (Gemini, OpenAI, Anthropic), Calculator, Date & Time, Text Formatter, Google Calendar | As they are |
| Email (SMTP) | A body with HTML tags of its own (`<p>`, `<br>`, `<a>`) is sent as HTML, with the values HTML-escaped so data cannot add links or markup. Any other body is sent as plain text, as written, with its line breaks |
| Telegram | Parse Mode HTML: values HTML-escaped. MarkdownV2: the reserved characters in values get a backslash. None: as they are. The text you type keeps its own markup |
| Notion Properties (JSON) | As they are, unless a value would change the JSON's structure (a quote that closes its string and adds a property); then that render escapes values, as before. Use `{{json x}}` to insert a value as a JSON string |
| Slack, Discord | As they are, except mentions: in a Slack incoming webhook `&`, `<` and `>` in values stay escaped (so `<!channel>` or a link from data is text), and Discord only lets the kinds of mention typed in the message notify anyone |

---

# 📜 Execution Logs & Monitoring

RXJ includes a comprehensive execution monitoring system.

## Pinned data and partial execution

Two ways to test one part of a workflow in the editor without running the rest again. Both are on a node's toolbar, under the flask button (a pin once the node is pinned).

* **Pin a node's output.** "Pin latest output" keeps what the node produced in its newest run; "Pin this output" on a line of the Execution Logs keeps the output of the run that is shown. A pinned node has a violet pin on the canvas. In runs started from the editor (Execute workflow, the chat panel, a partial run) a pinned node is **not run**: its pinned output is put into the workflow's data and the run goes on from there, down the branch that data leads to. Use it for a node that is slow, costs money (an AI Agent) or sends something, and for a trigger whose real event you do not want to wait for. **Unpin** makes it run again.
* **Live runs ignore pins.** A webhook, a schedule, the public chat, the API, a retry from the Executions page and a sub-workflow call always run every node. Pins are not copied into templates.
* **Run this node only** runs just that node. **Run from here** runs it and everything after it. In both, the nodes before it are not run: each gets its pinned data, or else the data it saved the last time it ran. IF, Filter and Switch nodes before it are the exception: they only decide and cost nothing, so they are evaluated again and every item takes the branch it belongs on. The node you asked for always runs, also when it is pinned; a pinned node after it is still not run. Other branches are not touched.
* **What a partial run needs.** The workflow has to be saved (the saved version runs), and the nodes before the chosen one need data: run the workflow once with Execute workflow, or pin them. If a node before it has neither, or the saved data took another branch and never reaches the node, the run fails and says which. A trigger, and a model, memory or tool plugged into another node, cannot be run by themselves.
* **In the logs** a node that was not run is marked "Not run: pinned data" or "Not run: data of its last run", with the data it was given.
* **Where the data comes from.** From what earlier executions stored, so it has been through the same redaction: a secret that was masked in the execution log is masked in pinned and saved data too. A workflow set to "Don't save node input/output" stores nothing, so it has nothing to pin and cannot be run partially. Saved data disappears with the execution it belongs to (retention); pinned data stays until it is unpinned or its node is deleted. A file in pinned data is a reference to a stored file, which expires as usual.
* **What is pinned** is what the node added to the workflow's data in that run (its own variables, and for a router its decision), up to 512 KB per node (`MAX_PINNED_DATA_KB`). For a trigger it is everything the run started with.
* **Limits.** Inside a Loop, the nodes of the loop body that come before the chosen node give the data of the loop's last round. A Merge set to wait for all inputs does not run in a partial run that covers only one of its branches.

## Canvas and organising

* **Rename workflow:** a workflow's menu on the Workflows page, or editor → Workflow settings → **Rename...**, or click the name at the top of the editor. Up to 200 characters. Only the name changes: nodes, webhook addresses and past runs stay the same, and unsaved canvas changes are kept. Builders and above can rename.
* **Duplicate workflow:** a workflow's menu on the Workflows page, or editor → Workflow settings → **Duplicate**. The copy is called "<name> (copy)" (then "(copy 2)"...), has new node ids, the same nodes, connections, credentials, secrets, settings (input/output saving, AI budget, time zone), folder and tags, and is **inactive**. The workflow limit applies.
* **Undo and redo:** the arrows at the top left of the canvas, or Ctrl+Z / Cmd+Z and Ctrl+Shift+Z / Cmd+Shift+Z (Ctrl+Y). Adding, deleting, moving (a whole drag is one step), connecting and saving a node's settings can be undone, up to 50 steps. Not while typing in a field or a dialog. The history lasts until the page is left; **Save** is still what stores the workflow.
* **Moving around:** drag the empty canvas to pan (left or middle button; the middle button and holding **Space** also pan from on top of a node). The mouse wheel zooms at the pointer and a trackpad pinch zooms, out to 5%. **Shift + drag** selects several nodes; dragging one of them moves them all. **Shift+1** (or the Fit view button) shows the whole workflow, **Shift+2** the selected nodes; not while typing or while a dialog is open. The minimap can be dragged and zoomed. The lock button stops nodes from being moved; panning and zooming still work.
* **Tidy up:** the button next to the sticky note button arranges the nodes left to right without overlaps (`src/features/editor/lib/tidy-up.ts`). Models, parsers, memory and tools stay under their agent, IF's true branch goes above false, separate workflows go under each other, and a sticky note moves with the nodes it lies behind. It is one undo step and only changes positions, so it is stored when you press **Save**.
* **Light and dark theme:** Light, Dark or System (the default, follows the device), under Settings → Profile and in the account menu. The choice is kept in the browser (`localStorage`, key `rxj-theme`), not in the account, and is applied before the page is painted. Only the signed-in pages have it: `THEMED_PATHS` in `src/config/theme.ts` lists them, and a test fails when a new dashboard page is missing. Public pages, hosted forms and the chat widget keep their own look. The colours are the tokens in `src/app/globals.css` (`html.light`, `.dark`, with `success`, `warning`, `info`, `pinned` and the `note-*` colours next to the existing ones): use those in new code, not Tailwind's fixed colours. A test checks that the tokens meet WCAG AA.
* **Sticky notes:** the note button next to the arrows adds one in the middle of the screen. Double-click to write, drag a corner to resize, pick one of five colours when it is selected. Notes sit behind nodes, are saved, versioned, exported and copied with the workflow, and **never run**: the engine leaves them out, so they start nothing and use no executions. Build with AI does not see them.
* **Folders and tags** on the Workflows page, like n8n's. **New folder** above the list; pick a folder (or "Not in a folder") and a tag to filter, with the number of workflows in each. A workflow's menu has **Move to folder** and **Edit tags...** (comma-separated; a new name becomes a tag, compared in lower case; up to 10 per workflow). With a folder or tag picked, Rename / Delete folder and Delete tag appear. Deleting a folder keeps its workflows outside any folder; deleting a tag removes it from every workflow. Moving a workflow does not change its "Updated" time. Folders are one level deep. Builders make and delete folders and tags; editors file and tag workflows.

## Workflow export and import (JSON)

Like n8n's Download and Import from File, for backups and for moving a workflow to another account.

* **Export:** editor → Workflow settings (gear) → **Download as JSON**. The file is the **saved** workflow (unsaved changes on the canvas are not in it): its name, nodes, connections and their settings, as `{ format: "rxj-workflow", version: 1, name, exportedAt, nodes, connections }`. The name of the file comes from the workflow's name.
* **What is never in the file:** stored credentials (only which credential a node uses, by id), webhook and signing secrets, WhatsApp verify tokens and app secrets, and Slack/Discord webhook URLs. Anything typed into ordinary fields (a key pasted into a header, a prompt) is exported as it is, like a template.
* **Import:** Workflows page → **Import** → pick the file. A new workflow opens; the original is never changed. Every node gets a new id. In the same account the nodes keep their credentials; in another account, references to credentials and to workflows (Execute Workflow) the account does not own are removed and the toast says how many must be selected again. Webhook-type triggers get a new URL with the new workflow, and their secrets must be typed again. The imported workflow is inactive.
* **Checks:** at most 2 MB and 500 nodes; the workflow limit applies; a node this server does not offer (SSH on the hosted app) is refused with the same message as a template; node types that do not exist are left out and named. An n8n file is recognised and refused with a clear message: n8n's node types are different, so its workflows have to be rebuilt.
* Workflow settings (Don't save node input/output, retention, AI budget) and version history are not exported. Importing needs the builder role in a workspace; exporting needs only viewer.

## Workflow version history

Every workflow keeps its earlier versions, so a change can be looked at and undone.

* **When a version is kept.** Every time **Save** changes the workflow's nodes or connections (a setting, a credential, a node's place, a connection). A save that changes nothing adds no version. A workflow that was changed without the editor's Save (made from a template, by Build with AI or by Create a chatbot, or given a WhatsApp connection on the chatbot's page) gets its version the first time it runs.
* **The History button** in the editor's header lists the versions, newest first, each with when it was saved and what changed since the one before: nodes **added**, **removed** and **changed** (by node type and variable name, for example "Changed: HTTP Request (myApiCall)"), connections added and removed, or "Layout only" when nodes were just moved. The summary names nodes; it never shows their settings.
* **Restore.** "Restore" on any version puts the workflow's nodes and connections back to that version, after a confirmation. The restore is itself kept as a new version ("restored from version 4"), so it can be undone the same way. If the workflow was changed without Save since its newest version, what it holds is kept as a version first. Unsaved changes on the canvas are lost, and the editor reloads. The workflow's name, its Active switch and its settings do not change. A restored node is only linked to a credential that still exists and is yours; a node type that no longer exists is left out; pinned data of nodes that are gone is removed. Restoring is in the audit log.
* **How long versions are kept.** The newest 50 per workflow, and of those the ones saved in the last 30 days (`WORKFLOW_VERSION_LIMIT`, `WORKFLOW_VERSION_DAYS`). The newest version always stays, however old. Versions are deleted with their workflow.
* **Executions record their version.** Each execution's page shows "Workflow version: Version 12": the saved workflow that run used. The number stays on the execution after the version itself was removed. Executions from before this feature say "Not recorded".
* **What a version holds.** A copy of the nodes and connections as they are stored, including anything typed into a node's fields. It is only readable by the workflow's owner, like the workflow itself, and the list of versions does not carry the nodes.

## Onboarding checklist

New accounts see **Get started with RXJ** above the workflows list: four steps with a button each, the next one highlighted, and a progress bar.

1. **Connect an account:** done when the account has a credential.
2. **Start from a template:** done once a template from the gallery was used (stored in `User.onboarding`).
3. **Run a workflow:** done when any of the account's workflows has an execution.
4. **Turn it on:** done when a workflow is active.

The steps are read from the account's own data, so an account that already did them never sees the list. It disappears when all four are done, or for good with its ✕.

## Sidebar and Settings

* **Sidebar.** The logo and the workspace switcher at the top; **Build** (Workflows, Templates, Chatbots) and **Operate** (Executions, Approvals, Credentials); and at the bottom your account button (initials, name, email), which opens **Settings**, **Usage**, **Billing**, **API Keys**, **Platform guide**, **Docs** and **Sign out**. It shows no usage numbers, and fits a 1366 × 768 window without scrolling. Collapsed, it shows the icons with tooltips; on a phone it opens as a sheet.
* **Settings** has its own menu (tabs on a phone) and one page per section, `/settings/<section>`; `/settings` opens Profile, and the old `/api-keys` opens Settings → API Keys.
  * **Account:** Profile (change your name), Security (change your password, two-factor authentication, sessions), API Keys. An account that signs in with Google or GitHub has no password; **Forgot your password?** on the login page gives it one. Name and password changes are in the audit log, without the values.
  * **Workspace:** General (name, invitations for you, leaving), Members & roles, Usage, Audit log (your account's sign-ins and changes).
  * **AI:** Contact memory (what agents remember about each contact, with delete buttons; see "Persistent memory"), AI budgets (this month's spend; the budget is set by the workspace's owner and admins). Model prices and RXJ AI included are the platform admins' settings and are only in their menu; anyone else who opens them by address reads "Admins only".
  * **Help:** **Platform guide** (`/settings/guide`), the customer's manual inside the app: a chapter for each part of RXJ (getting started, the editor, triggers, data and expressions, branches and approvals, forms, AI agents and models, chatbots, apps and credentials, templates and Build with AI, executions, teams and roles, a tour of Settings, usage and limits, the API and MCP, security, your own server, troubleshooting and support), with a search over every topic and links to the pages it describes. The words are `src/features/settings/lib/guide-content.ts` and follow the same rule as the Docs page: change a line together with the feature. Its numbers (node count, monthly runs, daily message caps) come from the code. On a self-hosted server the hosted app's chapters (limits and billing, the managed private server, RXJ AI included) are left out; the **For platform admins** chapter is only shown to admins.
    * **Ways into it.** The account menu's **Platform guide** item (next to **Docs**, the public getting-started page). The book button on **every node's toolbar** opens the topic about that node type in a new tab, so the canvas and unsaved changes stay. The editor's **Help** button is a menu: **Platform guide** (at the selected node's topic) and **Contact support**. A failed execution's error has **How to fix this (Platform guide)**, which opens the topic for that error (AI budget, daily message cap, RXJ AI credits, dangerous tools, approvals, WhatsApp's 24-hour window) or else the common problems. Which topic belongs to which node type and error is `src/features/settings/lib/guide-links.ts`; a new node type does not type-check until it has a topic there. A link to `/settings/guide#guide-topic-<id>` opens that topic's chapter and scrolls to it.
  * A section your role cannot use says so ("Owners and admins only", "Admins only") instead of showing its controls. The server checks the same rules.

## Teams and roles

Every account has a **workspace**, and can be a member of other people's. Workflows, credentials, executions, chatbots, evaluations, AI usage and budgets belong to the workspace you are working in; pick it in the sidebar. Your two-factor settings, sessions and API keys are your own.

* **Members.** Under **Settings → Members & roles** an admin invites someone by email with a role. No email is sent: the invitation waits until that person signs in to RXJ with that address, sees it under **Settings → General** and accepts or declines it. Where email verification is on, only a verified address can take an invitation. A member can leave; an admin can change a role or remove a member. What a member built stays in the workspace.
* **Roles.**

  | | Viewer | Editor | Admin | Owner |
  |---|---|---|---|---|
  | See workflows, executions, usage and the names of credentials | yes | yes | yes | yes |
  | Create, edit, run and delete workflows; chatbots, evaluations, approvals, templates | | yes | yes | yes |
  | Use a credential in a node | | yes | yes | yes |
  | Add, change and delete credentials; AI budgets; execution retention | | | yes | yes |
  | Invite, remove and change editors and viewers; rename the workspace | | | yes | yes |
  | Make or remove admins | | | | yes |

* **Credentials are used, never shown.** A member picks a credential by its name. Its value is not sent to any browser, the owner's included; only admins can replace or delete it.
* **Limits are per workspace.** The month's executions, AI credits and AI budgets are counted for the workspace's owner, whoever of its members acts. **Settings → Usage** shows what the workspace you are in used this month against each limit, its AI credits and AI spend; **Billing** is always about your own account.
* **Audit log.** What members do in a workspace is in its owner's audit log, with who did it.
* **How it is stored.** A workspace's data is kept under its owner's account: a workflow a member creates has the owner's user id and the workspace's id. That is why running a workflow, its credentials and its limits work the same for every member. Which workspace a request is for comes from a cookie that only picks among the workspaces the user is a member of; the membership and the role are read from the database on every request.
* **Not there yet.** One workspace per account: a second workspace, moving a workflow between workspaces and handing a workspace to another owner are not possible. An API key works in its owner's own workspace. The pages do not hide what a role cannot do; the server refuses it with a message that says which role it needs.

## Removed: Git sync, external secrets and SSO

They were for large companies and nobody used them, so there are no settings, server procedures or "Sign in with SSO" button any more. Their tables (`workspace_git`, `secret_store`, `sso_provider`) and the workspace's `environment` column stay until a later task drops them (see CLAUDE.md). Every workspace is a development workspace. A credential value is still read through `src/lib/external-secrets.ts`: without a secret store it is simply the saved value.

**Dependencies.** `better-auth`, `@better-auth/core`, `@better-auth/utils`, `@better-fetch/fetch` and `better-call` are pinned to exact versions that belong together. Upgrade them together. `@better-auth/sso` is still installed but no longer used.

## Agent evaluations

Test a workflow over a set of inputs, score what it answers, and compare runs. Open it with the **Evaluations** button in the editor's header (`/workflows/<id>/evaluations`).

* **Datasets.** A workflow has up to 20 datasets, each with up to 100 rows. A row is an **input** and what is **expected** for it: the expected output, a JSON schema, or grading criteria, depending on how the dataset is scored. Rows are added one at a time or pasted as JSON (`[{ "input": "...", "expected": "..." }]`).
* **How a row runs.** Each row is a real execution of the saved workflow, started from the trigger the dataset names: a **Chat Trigger** gets the input as the message (with a session of its own, so memory does not carry from row to row), a **Webhook** gets it as the request body, a **Manual Trigger** and **When Executed by Another Workflow** get the input's fields as starting data (a plain text is `input`). Pinned data is not used.
* **Output to score** names the part of the run's data that is scored, written like a variable: `agent.text`. Empty means all of the run's data.
* **Scorers.** *Exact match* (the same text, or the same JSON whatever the order of its keys), *Contains* (ignoring case and white space), *JSON schema match* (the output is JSON that fits the schema; a ```` ```json ```` block is unwrapped), and *LLM judge*: a model you pick grades each answer from 0 to 1 against the row's expected answer and the dataset's grading criteria, and 0.7 or more passes. The judge uses one of your model credentials or RXJ AI (included), like Build with AI.
* **Runs and the comparison.** Name a run ("gpt-4o-mini"), run it, change the model or the prompt in the editor, save, and run again. Each run shows its **score** (the average of its rows, a failed row counts as 0), rows passed, **cost** (the workflow's own model calls; the judge's cost is listed apart), **average time per row**, the models that answered and the workflow version. Tick up to four runs to see them side by side, row by row, with the best score, lowest cost and shortest time marked, each row's output and the reason for its score, and a link to its execution.
* **What a run costs and does.** Rows are executions: they count towards the plan's monthly executions (a run that would go over is refused), their model calls are paid for and count towards AI budgets, and their nodes do what they do, so a workflow that sends a message sends it for every row. One evaluation runs per workflow at a time, rows one after the other, each with 10 minutes to finish; a run can be cancelled. In the executions list these runs have the source "Evaluation".
* **Limits.** A workflow set to "Don't save node input/output" cannot be evaluated: there is no saved result to score. A row that reaches a Wait, Form or approval node does not finish on its own and counts as failed. Datasets, runs and results are only readable by the workflow's owner and are deleted with the workflow.

## Execution Tracking

Every workflow execution stores:

* Execution ID
* Workflow ID
* Trigger source
* Execution timestamps
* Final execution status
* Runtime context data
* Error information

---

## Node Execution Logs

Each node execution stores:

| Field       | Description             |
| ----------- | ----------------------- |
| nodeId      | Unique node identifier  |
| type        | Node type               |
| status      | Current node state      |
| startedAt   | Execution start time    |
| completedAt | Completion timestamp    |
| input       | Incoming execution data |
| output      | Node output             |
| error       | Failure details         |

---

## Supported Node States

| Status  | Meaning   |
| ------- | --------- |
| initial | Not run yet |
| loading | Executing, or paused at a Wait node |
| success | Completed |
| error   | Failed    |

An execution is Running, Waiting (paused at a Wait node), Success or Failed.

---

## Realtime Updates

Realtime workflow updates use:

* Inngest Realtime Channels
* Zustand stores
* React Flow node rendering

---

## Error Monitoring

* Sentry integration
* Stack trace monitoring
* Workflow failure propagation
* Node-level diagnostics
* Retry diagnostics

### Failure emails

When a run fails, the workflow's owner gets an email, **on by default** so nobody has to build an Error Trigger workflow first (`src/lib/failure-alerts.ts`).

* **What it says:** the workflow, the failed node, the error (redacted like the execution log, shortened to 1,000 characters) and links to the execution and the workflow.
* **At most one an hour per workflow.** A schedule that fails every minute sends one email, not sixty. The count is kept in the `rate_limit` table under `failure-alert:<workflowId>`.
* **Not sent** for test runs from the editor (Manual and "Test run from editor") or evaluation rows, and not for a workflow whose failures an Error Trigger already handles (its own, or one with scope "all"). A failing error workflow does send one.
* **Turning it off:** Settings → Profile → "Email me when a workflow fails" (`User.failureAlertEmails`, true for every account until switched off).
* Sent with Resend from `EMAIL_FROM`. Without `RESEND_API_KEY` nothing is sent, and the setting says so. An email that cannot be sent never changes how the run failed.

## Saving and leaving the editor

* **Unsaved changes** show as a dot on Save and, on wide screens, as text. Closing or reloading the tab, or following a link in the app, asks first. The browser's Back button does not ask.
* **Execute, the chat panel and "Run this node only / Run from here"** save the canvas first when it has changes, because runs use the saved workflow. If saving fails, nothing runs. On an active workflow this puts the changes live, like Save.
* **Node settings** that were changed ask before they are dropped by Escape, the X or a click outside.
* **Add a credential** under a node's credential list opens the right form in a new tab; the list is read again when you come back.
* Deleting a workflow or credential asks first.

## Background heartbeat

One Inngest job, `trigger-heartbeat`, runs every 5 minutes (`src/inngest/trigger-heartbeat.ts`). It queues every Schedule Trigger run of its five minutes as an event delayed to the exact minute, then checks the Gmail and RSS triggers that are due. It uses no Inngest steps: idle it costs about 8,640 executions a month (Inngest's free plan has 50,000, and counts runs and steps). Before, three jobs every minute cost about 259,200.

* A schedule that was just switched on or changed can take up to 5 minutes to apply. Switching one off applies at once: the engine asks again when the run starts, and creates no execution when it no longer applies.
* A queued run's id is made from the workflow and the minute, so a retried heartbeat starts nothing twice.
* Gmail and RSS nodes saved with "every minute" are checked every 5 minutes.
* Workflow runs still use Inngest steps, several per node, and count against the same allowance.

## Workflow time zone

Schedules used to run on UTC only, so a 9:00 report in Pakistan had to be written as `0 4 * * *`. Now each workflow has a **Time zone** (editor → Workflow settings → Time zone), like n8n's workflow setting.

* An IANA name such as `Asia/Karachi`, `Asia/Riyadh` or `Europe/London`; the picker lists the common ones first with their UTC offset and the time there now. Daylight saving is followed.
* Every Schedule Trigger in the workflow reads its cron on that clock: `0 9 * * *` in Asia/Karachi runs at 9:00 Pakistan time, and weekdays are that zone's weekdays. The Schedule Trigger dialog shows the zone and the next three runs.
* **No zone is UTC**, exactly as before, so existing workflows keep their times. Choosing UTC stores none. A stored name that stops being valid falls back to UTC.
* Stored as `Workflow.timezone`. Only schedules use it; `$now`, the Date & Time node and the timestamps in executions are unchanged.

---

# 🧠 AI Integrations

## AI Agent (Tools Agent)

Works like the n8n AI Agent: a chat model that decides which tools to call and loops until it has an answer.

* **Chat Model (required):** connect an OpenAI, Anthropic, Gemini, DeepSeek, Kimi, Qwen or Chat Model node to the Chat Model port; its credential and model are used. A **Model Router** can be connected instead, to try a cheap model first (see below).
* **Parser (optional):** a Structured Output Parser makes the agent answer with JSON in a structure you define; `{{output}}` becomes an object.
* **Memory (optional):** a Memory node keeps the last N messages per session and replays them as real chat turns. A **Postgres Memory** node adds a summary of older messages and long-term facts about each contact (see "Persistent memory").
* **Tools (optional):** any node connected to the Tools port becomes a tool. Give each one a name and description in the agent's settings. An MCP Client node adds all the tools of an MCP server; an Execute Workflow node makes another workflow a tool; a Vector Store node lets the agent search your documents.
* **`{{$fromAI "name" "description"}}`:** write this in any field of a tool node to let the agent fill in that value.
* **Prompt source:** taken from the trigger (`{{chatInput}}`, set by the Chat, Telegram and WhatsApp triggers) or defined in the node with `{{variables}}`.
* **Options:** System Message, Max Iterations (default 10), Max Tool Calls (default 25), Allow dangerous tools (off), Require approval per tool (see "Human approval for tools"), Return Intermediate Steps.

### Tool safety (prompt injection)

The model decides which tools to call, and it acts on text it has read: a chat message, an email, a web page. That text can try to give it orders. These limits apply to every agent:

* **Risk levels:** each connected tool is shown as Read, Write or Dangerous in the agent's settings.

  | Level | What it covers |
  | ----- | -------------- |
  | Read | Searching, getting and listing; Vector Store search; HTTP `GET`; Web Search and Read Web Page; calculations and text nodes |
  | Write | Sending a message; creating or updating a record; HTTP `POST`/`PUT`/`PATCH`; MCP Client; anything not known to be harmless |
  | Dangerous | SSH; raw SQL (Postgres and MySQL "Execute Query"); every delete operation and HTTP `DELETE`; Execute Workflow |

* **Dangerous tools are off by default.** With one connected and **Allow dangerous tools** unchecked, the run fails at the agent with a message naming the tool. Agents saved before this option existed count as unchecked, so a workflow that already uses such a tool needs the option switched on once.
* **Max Tool Calls** limits how many tool calls one run may make in total. The run fails with a clear error when the model asks for more.
* **SSH as a tool:** every `$fromAI` text value in the command is quoted for the shell automatically (inside `'...'`, `"..."` and `$( )` too), so it always arrives as one argument. A value placed inside backticks, `$(( ))`, a `#` comment, `$'...'` or after a heredoc cannot be quoted safely and fails the run.
* **Tool results are data:** the system message tells the model that tool results are untrusted data and never instructions, and each result is handed to the model inside a marked `<tool_result>` block.

These limits reduce the risk; they do not remove it. Give an agent only the tools and credentials it needs.

### Human approval for tools

Each tool in the agent's settings has a **Require approval** switch. When the model calls such a tool, the tool is not run: the run pauses (the execution shows as **Waiting**, using the same Inngest wait-for-event as the Wait node), a request with the tool's name and its arguments is sent to a person, and the run continues with their answer.

* **Default.** On for Write and Dangerous tools, off for Read tools, on AI Agent nodes added to the canvas since this exists. An agent that was already in a workflow keeps running without approvals until a tool's switch is turned on, so nothing that works today starts waiting for a person.
* **Send approval requests through** (one setting per agent):

  | Channel | Needs |
  | ------- | ----- |
  | In the app | nothing: the request appears on the **Approvals** page and on the execution's page |
  | Email | an SMTP credential and the address to ask |
  | Slack | an incoming webhook URL |
  | Telegram | a Telegram bot credential and the chat ID |
  | WhatsApp | a WhatsApp credential, the Phone Number ID and the number to ask. WhatsApp only delivers free text to someone who wrote to that number in the last 24 hours |

  Whatever the channel, the workflow's owner can also answer on the Approvals page.
* **Approve / Reject links.** `<app>/api/approvals/<id>?decision=...&expires=...&signature=...`. The signature (HMAC with `ENCRYPTION_KEY`) covers the request, the decision and the expiry, so a Reject link cannot be changed into an Approve link. A link opens a page that shows the tool and its arguments and asks for a confirmation; only that button answers, so a mail scanner or link preview that opens the link approves nothing. A request is answered **once**, by whoever is first, and the links stop working when it **expires** (default 24 hours, set per agent).
* **Approved:** the tool runs with exactly the arguments that were shown, and the agent goes on with its result.
* **Rejected:** the tool is not run, the agent is told `The user rejected this action` and goes on (it usually says so in its answer). A request that expires is treated the same way, with a message saying nobody answered in time.
* Several calls that need approval in one turn are asked one after the other. Calls waiting for approval count toward Max Tool Calls. The tools of an MCP Client node share that node's switch.
* The tool's arguments are shown as plain text everywhere: they are never rendered as HTML or evaluated as a `{{template}}`.
* Cancelling a waiting execution withdraws its requests. If the request cannot be sent (a wrong credential, say), the run fails with that error instead of waiting.
* **Output:** `{{output}}` and `{{<variableName>.output}}`, plus `intermediateSteps` when enabled.
* **Chat panel:** workflows with a Chat Trigger get an "Open chat" button in the editor to talk to the agent.

### Think Tool and AI Agent Tool

Two nodes that only belong on an AI Agent's **Tools** port.

**Think Tool** lets the agent stop and write down its reasoning or a plan before it goes on, which helps on tasks with several steps or before an action that is hard to undo.

* It has no effect: nothing is stored, sent or changed. The agent is answered "Thought noted." and carries on.
* The thought itself is in the agent's intermediate steps (switch on Return Intermediate Steps to see it).
* It is a "read" tool, so it never asks for approval. Each thought counts as one tool call toward Max Tool Calls.
* Its **Description** is what the agent is told the tool is for; use it to say when you want the agent to think.

**AI Agent Tool** is an agent that another agent can hand a task to (multi-agent). It has a **Model** and a **Tools** port of its own, a Name and a Description the calling agent sees, and its own System Message.

* **It sees only the task.** The calling model writes a `prompt` for it; nothing else of the conversation is passed on, and only its final answer comes back.
* **Approval is decided once, at the top.** A run can only pause for a person in the agent that is a step of the workflow. So the tools of an AI Agent Tool run without asking, and the whole call is one tool of the calling agent: its risk level is "write", and on agents with the risk-based default it requires approval, showing the task. Switch that off per tool in the calling agent's settings when its tools are harmless.
* **Dangerous tools** connected to it need its own **Allow Dangerous Tools** switch.
* **Mistakes are found before the run starts:** no model on its port, no description, or a dangerous tool that is not allowed fails the calling agent with the reason, instead of reaching the model as a tool that "did not work".
* Its model calls are recorded under its own name in the usage figures and held to the AI budget.
* Agents can call agents up to three deep; two AI Agent Tool nodes that are each other's tool fail with that message.
* It has no Memory or Structured Output Parser port: memory belongs to the agent the user talks to.

### Guardrails

Checks a text and sends the run on through its **Pass** or **Fail** output. Put it before an AI Agent to check what a user wrote (Text To Check `{{chatInput}}`), or after one to check the answer (`{{output}}`); **The Text Is** says which.

| Check | How | When it fails |
| ----- | --- | ------------- |
| Personal data | In the app, by pattern: email addresses, phone numbers, card numbers (13 to 19 digits that pass the card check digit) and national IDs (US Social Security number, Pakistan CNIC, India Aadhaar, UK National Insurance number). Each kind has a switch | Only with **Block**. With **Mask** each value becomes `[EMAIL]`, `[PHONE]`, `[CARD]` or `[ID]` and the text passes |
| Maximum length | In the app, in characters | The text is longer |
| Prompt injection | A chat model on the node's **Model** port judges the text: for a user's message, whether it tries to override the assistant's instructions or bypass its restrictions (a jailbreak); for an answer, whether the assistant was manipulated (it reveals its instructions, drops its rules) | The model says so |
| Allowed topics | The same model decides whether the text is about one of the topics you list; greetings and thanks pass | It is about something else |

* **The result** is at `{{guardrails.passed}}`, `{{guardrails.reason}}` (one line, why it failed), `{{json guardrails.violations}}` (every failed check) and `{{guardrails.text}}`, **the checked text with personal data masked**. Give `{{guardrails.text}}` to the next node instead of the original. Only the kinds and counts of what was found are reported, never the values.
* **Connect the Fail output** to what should happen then, for example a node that sends a polite refusal. An output with nothing connected simply ends that branch.
* **The model is only called when it has to be:** not when the text already failed on length or blocked personal data, and not for an empty text. It is given the masked text, so what was found is not sent to the model provider. Both model checks share one call, which is recorded in the usage figures and held to the AI budget.
* **A model check without a model on the port is an error**, not a pass. An answer of the model that cannot be read fails the text: a guard that cannot tell does not wave things through. If the model itself cannot be reached, the node fails like any other AI node.
* **Use a cheap, fast model** for the port; the check is a yes or no question. Of a very long text the model reads the first 6000 and the last 2000 characters.
* **What it does not promise.** Personal data is found by the usual ways it is written, not every way: a phone number spelled out in words, a name or a street address is not caught, and a ten or eleven digit order number is taken for a phone number. A model's verdict on prompt injection can be wrong in both directions. Guardrails is one layer next to tool approval, tool risk levels and the agent's own instructions, not a replacement for them.
* In a list it checks every item on its own and routes each one.

### Persistent memory (Postgres Memory)

A second node for the agent's Memory port, next to the simple Memory node. It keeps everything in the app's own database, so it needs no credential.

* **Chat history per session.** Every turn is stored under the Session ID (by default `{{sessionId}}`, which the chat, Telegram, WhatsApp, Messenger and Instagram triggers set). **Message Limit** (default 20, up to 100) is how many of the latest messages the model is given; older ones stay stored.
* **Summarise Older Messages** (off by default) keeps a running summary of what no longer fits in the limit and gives it to the model at the start of every turn. It is written by the agent's own model after a turn, once six messages have fallen out of the window, so not every turn pays for one. Its cost is recorded with the agent's. A summary that cannot be written never fails the run; it is tried again after a later turn.
* **Long-Term Facts** (on by default) are key/value notes about a contact that outlive the conversation: a name, a preference, an order number. The agent gets two built-in tools:
  * `recall_facts` reads everything saved about the contact;
  * `remember_fact` saves one fact under a short key, replaces it when the key exists, and removes it when the value is empty.

  What is saved is also shown to the model at the start of every turn, so it does not have to ask first. The two tools only touch the agent's own notes and never ask for approval.
* **Contact ID** says who the facts are about. Empty means the session. Use something that stays the same for a person, for example `{{whatsapp.from}}` or a customer ID, so the facts are there in the next conversation too.
* **Seeing and deleting them:** Settings → AI → **Contact memory** lists every contact with facts (newest change first, searchable by contact or fact) with a delete button per fact and **Delete all** per contact, for example when a customer asks to be forgotten. Viewers can look; editors and up can delete. Deleted facts are gone for good: the agent no longer knows them.
* **Limits:** 50 facts per contact, a key of up to 64 characters (lower case letters, digits and `_`), a value of one line of up to 500 characters.
* **Facts belong to the account, not to one workflow.** Every agent of the same account that uses the same Contact ID sees and changes the same facts. Another account never does.
* **What the model wrote is treated as notes.** The summary and the facts are given to the model marked as data, with the instruction not to follow anything written inside them, and a fact cannot contain line breaks or angle brackets. This lowers, but cannot remove, the risk that a user talks the agent into "remembering" an instruction.
* Facts and summaries hold what people told the agent. They are deleted with the account. There is no screen to view or delete them yet; the agent removes a fact when asked to forget it.
* The older **Memory** node works as before.

### Website chat widget

Switch on **Make chat public** in the Chat Trigger's settings, save and activate the workflow, and anyone can chat with it:

* **Embed snippet:** `<script src="<app>/widget.js" data-id="<id>" async></script>`, shown in the settings to copy. It adds a floating chat button to a website; a click opens the chat window. On a phone the window fills the screen.
* **Hosted chat page:** `<app>/chat/<id>`, the same chat on a page of its own. The widget shows this page in a frame, so the website's styles and scripts cannot reach into the conversation.
* **Look:** title, colour, welcome message (shown first, not sent to the workflow) and an avatar (the https address of an image).
* **Urdu and Arabic:** the chat's direction is Automatic (from the title and welcome message), left to right, or right to left. Right to left mirrors the layout and puts the button on the left; every message is always shown in the direction of its own text.
* **One conversation per visitor.** A visitor's browser makes a session id and keeps it in its storage (when storage is blocked the chat still works until the page is closed). The workflow gets it as `{{sessionId}}`, in the form `widget:<id>:<visitor>`, so a Buffer Memory node remembers each visitor separately. A returning visitor sees their conversation again; **New chat** starts a fresh one.
* **Allowed domains:** a list of sites that may show the widget (`example.com`, `*.example.com`). Browsers refuse to frame the chat anywhere else, and `widget.js` shows no button there. Empty means any site. The hosted chat page itself is always reachable by its link.
* **Rate limits:** 60 messages per minute per widget (`CHAT_WIDGET_RATE_LIMIT_PER_MINUTE`) and 10 per minute per visitor (`CHAT_VISITOR_RATE_LIMIT_PER_MINUTE`), counted both by session id and by address.
* **Answers are not streamed.** The agent's answer is produced in a background run, so the chat shows a typing indicator and then the whole answer. Only the agent's answer (`output`) is ever sent to the visitor, never the rest of the run's data. The workflow must keep "Save execution data" on: the answer is read from the run's saved output.
* **"Talk to a human" (optional):** a button under the chat. The visitor can leave an email or phone number; the conversation is sent to the person you set, by email (SMTP credential), Slack (an incoming webhook, or a Workflow Builder webhook with a text variable named content; nothing the visitor wrote can mention anyone in Slack) or WhatsApp, and the bot stops answering in that conversation. Messages written afterwards are kept and answered with a short note. The person replies through their own channel: there is no agent inbox in the app. If the message cannot be sent, the visitor is told and the bot keeps answering.
* Conversations of the widget are stored for 30 days. Every message is a workflow execution and counts toward the plan's monthly executions. A message has at most 4000 characters.

## Model nodes

| Node | Description |
| ---- | ----------- |
| OpenAI | GPT models with dynamic prompts |
| Anthropic | Claude models (default `claude-sonnet-5-5`) |
| Gemini | Google Gemini models |
| DeepSeek | DeepSeek models (default `deepseek-flash`) |
| Kimi | Moonshot AI's Kimi models (default `kimi-k2.6`), international or China region |
| Qwen | Alibaba Cloud's Qwen models (default `qwen-plus`), international or China region |
| Chat Model | Any OpenAI-compatible API, with a preset per provider (below) or a custom base URL |

A model node can run as a step, or be connected to a model port (an AI Agent's Chat Model port, the Model port of a Text Classifier and others, or a Model Router). Connected, it needs only its credential: the canvas shows the model's name under it, and its settings have no System Prompt or User Prompt, because the connected node provides the prompt. Prompts written earlier are kept and come back when the node is a step again.

### Chat Model provider presets

The Chat Model node's **Provider** dropdown fills in the provider's base URL and suggests its models. The list lives in `src/features/executions/lib/chat-model-providers.ts`.

| Provider | Base URL | Suggested models |
| -------- | -------- | ---------------- |
| OpenRouter | `https://openrouter.ai/api/v1` | `~openai/gpt-sol-latest`, `~anthropic/claude-sonnet-latest` |
| Groq | `https://api.groq.com/openai/v1` | use Load models |
| Together AI | `https://api.together.ai/v1` | `MiniMaxAI/MiniMax-M3` |
| Mistral | `https://api.mistral.ai/v1` | `mistral-small-latest`, `mistral-large-latest` |
| DeepSeek | `https://api.deepseek.com` | `deepseek-flash`, `deepseek-v4-pro` |
| Zhipu Z.ai (international) | `https://api.z.ai/api/paas/v4` | `glm-5.3`, `glm-5.3-flash`, `glm-5.2`, `glm-4.7`, `glm-4.7-flash`, `glm-4.5-flash` |
| Zhipu BigModel (China) | `https://open.bigmodel.cn/api/paas/v4` | the same, and `glm-4-flash-250414` |
| MiniMax (international) | `https://api.minimax.io/v1` | `MiniMax-M3`, `MiniMax-M2.7`, `MiniMax-M2.7-highspeed` |
| MiniMax (China) | `https://api.minimaxi.com/v1` | `MiniMax-M2.7`, `MiniMax-M2.7-highspeed` |
| ByteDance Volcengine Ark (Doubao) | `https://ark.cn-beijing.volces.com/api/v3` | `doubao-seed-2-0-pro-260215`, `doubao-seed-1-6-251015`, or an endpoint ID (`ep-...`) from the console |
| Xiaomi MiMo | `https://api.xiaomimimo.com/v1` | `mimo-v2.6-pro` |
| SiliconFlow (international) | `https://api.siliconflow.com/v1` | `Qwen/Qwen3-32B` |
| SiliconFlow (China) | `https://api.siliconflow.cn/v1` | `deepseek-ai/DeepSeek-V4-Flash`, `moonshotai/Kimi-K2.7-Code` |
| Kimi (Moonshot AI) | `https://api.moonshot.ai/v1` | `kimi-k2.6`, `kimi-k3`, `kimi-k2.7-code` |
| Qwen (Alibaba Cloud) | `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` | `qwen-plus`, `qwen-turbo` |
| Ollama | `http://localhost:11434/v1` | use Load models |
| Custom base URL | typed in | typed in |

* **International and China platforms are separate.** Zhipu, MiniMax and SiliconFlow each run two platforms with their own accounts: an API key from one does not work on the other. Pick the preset of the platform the key came from.
* **Load models** (on the Chat Model, DeepSeek, Kimi and Qwen nodes) asks the provider for its current list with the selected credential (`GET <base URL>/models`) and shows it to pick from. When that fails, for example because the provider has no such list or refuses the key, the reason is shown and the suggested models stay. The model field always accepts a typed ID. The request goes through the same guard against private addresses as the node itself.
* **"Data processed in China"** appears under the model field when requests go to a provider's servers in mainland China: Zhipu BigModel, MiniMax (China), Volcengine Ark, SiliconFlow (China), DeepSeek, and the China region of the Kimi and Qwen nodes. It follows the address requests are sent to (`MAINLAND_CHINA_HOSTS` in the same file), so a custom base URL that is not on that list shows nothing, whatever country it is in.
* **"Free"** marks models the provider offers at no charge: Zhipu's `glm-4.7-flash`, `glm-4.5-flash` (and `glm-4-flash-250414` on BigModel), and OpenRouter models whose ID ends in `:free`. The list is `src/config/free-models.ts` and nothing else: change that file to mark or unmark a model. Free tiers have rate limits, and providers change them: the provider's pricing page is what counts.
* **Retired model IDs.** Providers retire models. Moonshot discontinued the `moonshot-v1` models (the Kimi node's old default) on 31 August 2026, and DeepSeek announced the end of the `deepseek-chat` and `deepseek-reasoner` names for 24 July 2026. A node saved with one of those keeps it, and its dialog says so and names a current model; the node is not switched on its own, because another model has another price.
* The model IDs above are what each provider's documentation showed on 10 October 2026. They go out of date; Load models does not.

### Fallback models

A Chat Model node can name up to 5 **Fallback Models**: an ordered list of other models to try when its own model does not answer.

* **When the next model is tried:** the model timed out (Fallback Timeout, 60 seconds by default), answered HTTP 429 or a 5xx error, or could not be reached. A wrong API key or a bad request (401, 400...) is **not** passed on to a fallback: that is a mistake in the settings, and the run fails with the provider's own error.
* **Each line** has a model ID and, optionally, another provider preset and another credential. Left as they are, the node's own provider and credential are used, which is the usual case for a second model at the same provider. Another provider needs its own credential.
* **Where it applies:** when the node runs as a step, and when it is the model of an AI Agent, a Text Classifier or an Information Extractor. In an agent's loop every call starts with the first model again.
* **The last model** on the list has no time limit, because nothing can take over from it.
* If every model fails, the error names each one and why: `all 3 models failed (openrouter / a: HTTP 429; groq / b: timeout; ...)`.

The DeepSeek, Kimi, Qwen, OpenAI, Anthropic and Gemini nodes have no fallback list. Put them behind a Model Router, or use a Chat Model node.

### Model Router

A sub-node for the AI Agent's **Chat Model** port. Plug one model node into its **Cheap** port and another into its **Strong** port, and connect the router to the agent.

* The agent asks the **cheap** model first.
* The **strong** model takes over when the cheap one returns **any error** (also a wrong key) or takes longer than Cheap Model Timeout (120 seconds by default). If the cheap node is a Chat Model with fallbacks, a timeout, 429 or 5xx tries those first.
* With a **Structured Output Parser** on the agent: when the cheap model's final answer does not have the required structure, the strong model answers instead (option "Switch when the output parser fails", on by default). The tools are **not** run a second time: the strong model is given the question, what the tools returned and the cheap model's draft. "Fails validation" means what it meant before: the answer is not JSON that can be read.
* If the strong model fails too, the run fails as it would without a router.

### Which model answered

Nodes that can switch models say so in their output:

| Field | Meaning |
| ----- | ------- |
| `modelUsed`, `providerUsed` | The model that gave the (final) answer |
| `fallbackUsed` | `true` when a model other than the first choice answered at least one call |
| `modelAttempts` | Every attempt in order: `{ provider, model, outcome }`, where outcome is `answered`, `timeout`, `connection error`, `HTTP 429`... The provider's error text is not kept here |
| `modelRoute` | AI Agent with a Model Router only: `{ tier: "cheap" \| "strong", reason }` |

They are on the Chat Model, DeepSeek, Kimi and Qwen nodes (`{{chatModel.modelUsed}}`) and on the AI Agent (`{{aiAgentOutput.modelUsed}}`); the Text Classifier and Information Extractor have `modelUsed` and `fallbackUsed`. Token usage and cost (see AI token usage and cost) are recorded per model that answered, each at its own price.

## AI nodes

| Node | Description |
| ---- | ----------- |
| Model Router | Plugs into the AI Agent's Chat Model port: a cheap model first, a stronger one when it fails or its answer does not fit the parser |
| Text Classifier | Sorts text into your categories with a connected model and continues on that category's output |
| Information Extractor | Pulls named values (`name (type): description`) out of free text |
| Analyze Image / Document | Reads an image or a PDF, scans included, with a vision model: all its text (OCR), named fields, or a description. See "Analyze Image / Document" |
| Structured Output Parser | Plugs into the AI Agent's Parser port to force a JSON structure |
| Vector Store | Insert, search and delete documents by meaning (RAG), with OpenAI, Gemini or OpenAI-compatible embeddings. Text splitting, metadata filters, reranking, and pgvector when the database has it (see "Vector Store and Document Loader") |
| Document Loader | Loads a Google Drive folder or a Notion database into a Vector Store collection, skipping documents that have not changed |
| MCP Client | Gives an AI Agent the tools of an MCP server (Streamable HTTP, or SSE for older servers) |
| Think Tool | A tool for an AI Agent: it writes down its reasoning; nothing else happens (see "Think Tool and AI Agent Tool") |
| AI Agent Tool | An agent with its own model, tools and description on another agent's Tools port (multi-agent) |
| Guardrails | Checks text before or after an agent: personal data (mask or block), maximum length, prompt injection and allowed topics, with Pass and Fail outputs (see "Guardrails") |

### MCP: client and server

**MCP Client** gives an AI Agent the tools of an MCP server. Its **Transport** is *Streamable HTTP* (the default: one URL, usually ending in `/mcp`) or *SSE* for older servers (one URL, usually ending in `/sse`, that the client keeps open while the answers arrive on it). With SSE the node opens a connection for each tool call and closes it again, so nothing stays open when the agent stops; the credential is only sent to the server's own site. Servers that only run locally over stdio are not supported.

**MCP Server Trigger** makes a workflow a tool that MCP clients (Claude, Cursor, another agent, or this app's own MCP Client node) can call.

* **Address:** `<app>/api/mcp/<workflow id>`, Streamable HTTP, shown in the node. The workflow has to be active.
* **Bearer token:** callers send `Authorization: Bearer <token>`. The token is typed into the node, has to be at least 16 characters, is compared in constant time and is never accepted in the address. Requests are rate limited per workflow before the token is checked.
* **One trigger node is one tool:** a Tool Name, a Tool Description (the calling model decides from it when to use the tool) and its input schema.
  * **Parameters** are one per line, `name (type): description`, with the types string, number, integer, boolean, list and object. A parameter is required unless it says `optional`: `includeItems (boolean, optional): Also return the line items`.
  * **Input Schema (JSON)** takes a JSON Schema of type object for what the lines cannot express, and is then used instead.
* **Several tools:** put several MCP Server Trigger nodes in the workflow, each with its own branch. A call runs only the branch of the tool that was called. Use the same token on all of them; a tool is only offered to callers that have its node's token.
* **In the workflow** the call is at `{{mcp.arguments.<parameter>}}`, `{{json mcp.arguments}}` and `{{mcp.tool}}`. Arguments are checked against the schema first (required ones present, the right type at the first level); a wrong call is answered to the model as a tool error and does not start a run.
* **What the caller gets back**, in this order:
  1. the body of a **Respond to Webhook** node, as soon as one has run;
  2. the variable named in the trigger's **Result** field, for example `agent.output`;
  3. everything the run produced, as JSON.
* A failed run is returned as a tool error with the run's error message. A run that reaches a Wait or approval step answers that it is paused. A run that takes longer than 50 seconds (`MCP_TOOL_TIMEOUT_MS`) answers that it is still running; it carries on, and its result is in the executions list.
* A workflow set to "Don't save node input/output" has no result to return unless it uses a Respond to Webhook node.
* The server is stateless: no sessions, no event stream (a `GET` is answered `405`, as the transport allows), tools only. It speaks protocol versions `2025-06-18`, `2025-03-26` and `2024-11-05`.
* **Every tool call is a workflow execution** and counts as one. Whoever has the address and the token can run the workflow, so treat the token like a password and change it in the node to revoke access.

### Vector Store and Document Loader (RAG)

The Vector Store keeps text in chunks with an embedding each, per user and collection, and finds the chunks closest in meaning to a query. The Document Loader fills a collection from a Google Drive folder or a Notion database.

**Inserting**

* **Split By** cuts long text into chunks: by **characters** (the default, as before), by **tokens**, or by **Markdown headings**. Chunk Size and Chunk Overlap apply to all three; an overlap of 0 means none.
  * Tokens are estimated at four characters each. No tokenizer is bundled, and Urdu, Arabic or Chinese text makes more tokens than that.
  * With Markdown headings every section is a chunk of its own and starts with the headings it sits under ("Guide > Returns"), which are also saved as the chunk's `heading` metadata. A section longer than Chunk Size is cut further; a `#` inside a code block is not a heading.
* **Document ID** (optional) names the document. Inserting the same text again then does nothing (`unchanged: true`), and a changed text replaces the old chunks instead of adding to them. Without it every insert adds chunks, as before.
* One document can make at most 200 chunks.

**Searching**

* **Metadata Filter** is a JSON object, for example `{"source": "faq"}`. Only chunks whose metadata contains every field of it with the same value are searched (nested objects too; a list in the filter needs each of its entries in the stored list). Values are not converted: `3` does not match `"3"`.
* **Rerank With** fetches more candidates than Limit (five times as many, between 20 and 50), has a second model read the query together with each one, and returns the best Limit:
  * **Cohere Rerank** or **Jina Reranker**, with a Rerank Credential (a Cohere key, or the Jina key also used by Read Web Page). Their calls are not in the AI usage figures, because they are not billed by token.
  * **Connected chat model**: connect a model node to the Vector Store's **Rerank Model** port. Its call is recorded like any other. If its answer is not a list of passage numbers, the results keep their order and `rerankNote` says so.
  * Each match keeps its embedding `score` and gets a `rerankScore`; `reranked` says whether the order came from the reranker.
* `engine` in the result says who compared the embeddings: `pgvector`, `pgvector-index` or `app`.

**pgvector**

* When the database has the `vector` extension, the migration creates it and adds an `embeddingVector` column next to the existing `embedding` array, with HNSW indexes for embeddings of 768, 1024, 1536 and 3072 dimensions (cosine distance). Searches are then answered by the database, with no limit on the size of a collection.
* A collection of up to 10,000 chunks is compared exactly, in the database. Above that the index is used when there is one for the model's size and pgvector is 0.8 or newer; if the index finds fewer chunks than asked for, the exact comparison runs after it.
* **The old way stays as the fallback.** Without the extension, with `VECTOR_STORE_ENGINE=app`, or when a pgvector query fails, the collection's most recent 5000 chunks are read and compared in the app, as before. Every chunk keeps its plain array for that.
* **Existing stores keep working unchanged.** Chunks saved before the upgrade get their pgvector value the first time their collection is searched or inserted into.
* If the extension cannot be set up, the migration still succeeds and writes a warning. The drift check then shows the `embeddingVector` column as missing.

**Document Loader**

* **Google Drive Folder**: every Google Doc (exported as Markdown), Sheet (first sheet, as CSV) and Slides file, PDF with a text layer, Word `.docx` and text file directly in the folder. Sub-folders are not opened; pictures, scanned PDFs and old Office formats are skipped with the reason.
* **Notion Database**: every row is one document made of its title, its properties as `Name: value` lines, and the page's blocks as Markdown. Share the database with your Notion integration first.
* **Unchanged documents are skipped.** Every chunk stores a hash of its document (text, embedding model, split settings and metadata) and the source's own version of it (Drive's modified time and checksum, Notion's last edited time). A document whose version is the same is not even downloaded; one whose text turns out to be the same is not embedded again; a changed one replaces its old chunks in one transaction.
* It needs two credentials: the **Source Credential** (a Google account, or a Notion integration) and the **Embeddings Credential**.
* **Max Documents** (default 25, up to 100) are read per run, most recently changed first. Each document is its own step, and one that fails is reported in `documents` without stopping the others.
* **Remove Deleted Documents** (off by default) also removes the chunks of documents that are no longer in the folder or database. It only acts when the run saw the whole source.
* Chunks get `source`, `title`, `url` and `documentId` metadata, plus your own, so a search can filter on them.
* Put it after a Schedule Trigger to keep a collection up to date.

### Analyze Image / Document

OCR and vision for a file a workflow has: a Form Trigger upload, an image sent to a Telegram or WhatsApp bot (`telegram.image`, `whatsapp.image`), an HTTP Request download, a Google Drive or Gmail file.

* **Input:** a file variable (`form.invoice`, `download.file`) that holds an image (JPEG, PNG, WebP, GIF, TIFF) or a PDF.
* **Modes:**

  | Mode | Result |
  | ---- | ------ |
  | Extract All Text | `{{analysis.text}}`: the document's text in reading order, tables as rows |
  | Extract Fields | `{{analysis.output.<field>}}`, from lines of `name (type): description`, the same format and types as the Information Extractor. A field the document does not have is null |
  | Describe | `{{analysis.description}}`; "What To Describe" can ask something specific |

* **Model:** connect a model that can read images to the node's Model port: OpenAI, Gemini or Anthropic, or a Chat Model node with a vision model of its provider (for example GLM-4.6V on Zhipu, or a Qwen-VL model). A model that cannot read images fails with the provider's error and a hint to use a vision model. A Chat Model's fallback models are used as usual, and the call is counted in AI usage and cost.
* **PDFs:** each page that has text is given to the model as that text. A page without text is a scan: the picture on it is taken out of the PDF and given to the model as an image. So a typed PDF costs text tokens, a scanned one image tokens, and a mixed one each page as it is.
* **Max Pages (PDF):** how many pages are read, from the first; default 5. The server's limit is 20 (`VISION_MAX_PDF_PAGES`). The result says how much was read: `pages`, `pagesRead`, `truncated` and `scannedPages`.
* **Images** are turned upright and scaled down to 1600 pixels on their longest side before they are sent.
* Text inside the document is treated as content, never as instructions to the model. As an AI Agent tool the node counts as Read.
* Limits: scanned pages are not redrawn, the scanner's picture is used as it is. A page that is only vector drawings without text gives nothing; a scan stored as many small strips is read from its first four pieces. Reading a PDF has the same time limit as Extract from File. HEIC photos are not supported: convert them to JPEG first.
* **Templates:** two templates in the gallery use it: **Invoice to Google Sheets** (upload form, extract fields, append a row) and **CV screening: score and email** (upload form, extract text, score against your job description, email the result).

---

# 🔔 Trigger Nodes

| Trigger             | Description                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------- |
| Manual Trigger      | Manual execution on user demand                                                                            |
| Schedule Trigger    | Time-based automatic triggers that start on the minute using custom Cron intervals (e.g., `*/5 * * * *`), read on the workflow's time zone (Workflow settings → Time zone; UTC when none is set). The dialog shows the zone and the next three runs |
| Webhook Trigger     | Runs on any HTTP request to `/api/webhooks/trigger/<workflowId>`, protected by a per-node secret. Respond immediately, when the last node finishes, or with a Respond to Webhook node |
| Chat Trigger        | Runs when a message is sent from the editor's chat panel, or (with "Make chat public") from the hosted chat page or the website widget; provides `chatInput` and `sessionId` |
| Telegram Trigger    | Runs when your bot receives a message. The bot's webhook is registered when the workflow is activated. A voice message is given as a file at `{{telegram.voice}}`, a photo at `{{telegram.image}}` (its caption is `{{chatInput}}`) |
| WhatsApp Trigger    | Runs when your WhatsApp Business number receives a message (verify token + signature check). With a WhatsApp credential selected, a voice message is given as a file at `{{whatsapp.voice}}` and an image at `{{whatsapp.image}}`. A tapped reply button or list row gives `{{whatsapp.replyId}}` |
| Gmail Trigger       | Runs when a new email arrives; polls every 5, 15 or 60 minutes with an optional Gmail search filter. One poll starts at most 50 runs, oldest email first; when more arrived, the rest follow at 10 a minute until none are waiting (a burst of up to 500 emails is kept) |
| Messenger Trigger   | Runs when someone messages your Facebook Page, or comments on one of its posts (**Trigger On**, optional keywords and posts; verify token + signature check; see "Messenger and Instagram") |
| Instagram Trigger   | Runs when your Instagram professional account receives a direct message, or a comment on a post or reel (verify token + signature check) |
| Typeform Trigger    | Runs when a typeform is submitted; answers are available by question title                                 |
| Shopify Trigger     | Runs when an order is created, paid, fulfilled or cancelled, a product is created or updated, a customer is created or a checkout changes (HMAC signature check; see "Shopify and WooCommerce") |
| WooCommerce Trigger | Runs when an order is created, updated or paid, or a product or customer changes (signature check; optional order status filter) |
| Form Trigger        | Runs when someone submits the workflow's own hosted form at `/forms/<id>` (see "Forms")                    |
| MCP Server Trigger  | Makes the workflow a tool of an MCP server at `/api/mcp/<workflow id>`, protected by a bearer token (see "MCP: client and server") |
| RSS Feed Trigger    | Runs when a new item appears in an RSS or Atom feed; polls every 5, 15, 60 minutes or daily. One poll starts at most 50 runs, oldest item first; the rest are picked up by the next polls |
| Google Form Trigger | Form submission automation                                                                                 |
| Stripe Trigger      | Payment event automation                                                                                   |
| Error Trigger       | Runs when a workflow fails (this workflow, or all of your workflows), for alerts                           |
| When Executed by Another Workflow | Start of a sub-workflow called by an Execute Workflow node or an AI Agent tool               |

Telegram, WhatsApp, Messenger, Instagram, Typeform, Shopify, WooCommerce and Stripe need `NEXT_PUBLIC_APP_URL` to be a public https address. Every webhook route is rate limited per workflow.

## Google Sheets rows

The Google Sheets node has five operations, like n8n's. Row 1 of the tab holds the column names; matching ignores case and spaces at the ends of a column name.

| Operation | Fields | Output |
| --------- | ------ | ------ |
| Append Row | Row Values, comma-separated: one per column. A comma inside a `{{variable}}`'s value stays in its cell; a template with no comma of its own (`{{line}}`) spreads its value over columns as before | `{ updatedRange, updatedRows, updatedCells }` |
| Get Rows | optional Filter Column and Filter Value | `{ rows, count }`. Each row is an object by column name with `row_number`. Add a Split Out on `sheetsResult.rows` to run the next nodes once per row |
| Lookup Row | Column to Match On, Value to Match | `{ found, row, rowNumber, matches }`; `row` is `null` when nothing matches |
| Update Row | Column to Match On, Value to Match, Values to Set | changes the cells of the **first** matching row only and leaves its other columns (and formulas) alone. `{ updated, rowNumber, row, matches }`; `updated: false` when nothing matches (not an error) |
| Append or Update Row | the same | updates the first match, or appends a new row with the match value and the values set. `{ action: "updated" \| "appended", rowNumber, row }` |

* **Values to Set** is one `Column: value` per line, for example `Status: Paid`. The lines are split before the values are rendered, so data with a colon or a line break in it stays in its column. A column that is not in row 1 is an error that lists the columns there.
* A value equals when both, trimmed, are the same text as Google Sheets shows it (formatted values).
* Blank headings are named after their column letter (`C`), a repeated heading gets `_2`. Empty rows are skipped.
* Get Rows returns at most 3 MB of rows, then says `truncated: true` with a warning; filter to get fewer.
* **Values are written as typed, never as formulas from data.** Nothing is HTML-escaped (`O'Brien & Sons`, not `O&#x27;Brien &amp;`). Every write uses USER_ENTERED, so dates and numbers are recognised; a value from data that starts like a formula (`=`, `+`, `-`, `@`) is written as text (a leading apostrophe Sheets does not show), so a form answer like `=IMPORTXML(...)` cannot run in the sheet. Plain numbers (`-500`, `+923001234567`) stay numbers, and a formula typed in the node itself (`=TODAY()`) still works (`googleSheet/row-values.ts`).
* Nodes saved before these operations existed keep appending as before. As an AI Agent tool, Get Rows and Lookup count as Read tools; the others as Write.

## Google Calendar: List Events

The Google Calendar node's **List Events** operation, like n8n's "Get Many" with a time range.

* **Fields:** Calendar ID (`primary` by default), Start of range and End of range (required, ISO date and time such as `2026-12-31T10:00:00+05:00`; expressions work), optional Search text and Max Events (50 by default, at most 250).
* **Output:** `{ events, count, busyCount, isFree }`. Every event that overlaps the range is listed in start order, and recurring events are expanded into their occurrences. Each event is `{ id, summary, description, location, start, end, allDay, status, busy, htmlLink, attendees }`.
* **Is the slot free?** `isFree` is `true` when no event in the range blocks the time. Cancelled events and events set to "Free" in Google Calendar do not block it. A booking flow: List Events for the requested slot → IF `{{calendar.isFree}}` → Create Event, otherwise reply with another time.
* More events than Max Events adds `truncated: true`.
* A range that is not a date, or that ends before it starts, fails before anything is sent to Google. As an AI Agent tool, List Events is a Read tool.

## WhatsApp buttons and list menus

The WhatsApp node's **Send Reply Buttons** and **Send List Menu** operations send Meta's interactive messages, so customers tap a choice instead of typing it.

* **Send Reply Buttons:** Message, up to 3 **Buttons**, one per line as `id | title` (a title is at most 20 characters). An optional Header (60) above and Footer (60) below.
* **Send List Menu:** Message, the **Menu Button** that opens the list (20 characters, "Choose" by default) and up to 10 **Rows**, one per line as `id | title | description` (24 and 72 characters; the description is optional). A line starting with `#` opens a section with that title; with more than one section each needs a title.
* A line with only a title gets an id made from it (`Yes, book it` → `yes_book_it`). Ids must be different from each other.
* **The answer:** when the customer taps, the WhatsApp Trigger runs with the title at `{{whatsapp.text}}` (and `{{chatInput}}`, so an AI Agent reads it like typed text) and the id at `{{whatsapp.replyId}}`. Route on the id with a Switch. A template's quick-reply button gives its payload there too.
* Like free text, interactive messages only reach someone who wrote to you in the last 24 hours.
* Text that is too long, too many buttons or rows, or a repeated id fails with a message saying which, before anything is sent.

## Duplicate deliveries and retry

Providers re-send an event when they are unsure it arrived. Each trigger remembers the events it accepted for 7 days and ignores a repeat:

| Trigger | Recognised by |
| ------- | ------------- |
| Stripe | The event id |
| WhatsApp | The message id |
| Messenger, Instagram | The message id (`mid`) |
| Telegram | The update id |
| Typeform | The submission's event id |
| Shopify | The event id Shopify sends with every attempt (`X-Shopify-Event-Id`), per event type |
| WooCommerce | The delivery id; for "Order paid" and the order status filter, the order itself, so an order starts one run however often it is updated |
| Google Form | The response id |
| Gmail, RSS Feed | The message or item id |
| Webhook | An optional `Idempotency-Key` (or `X-Idempotency-Key`) header sent by the caller; a repeat answers `{ "duplicate": true }` |

Every execution also keeps the trigger and the data it started with, so it can be run again: **Retry** on a failed execution's page (or **Run again** on a successful one), or `POST /api/v1/executions/:id/retry`. A retry uses the workflow as it is now, which is how a failed webhook delivery is replayed after the workflow has been fixed.

---

# ⚙️ Action Nodes

## Core and flow

| Node             | Description                                                               |
| ---------------- | ------------------------------------------------------------------------- |
| AI Agent         | n8n-style Tools Agent with Chat Model, Parser, Memory and Tools sub-nodes |
| HTTP Request     | Call any API: headers, query parameters, Basic / Bearer / Header / Query auth from credentials (Query Auth adds an API key to the URL when the request is sent, for APIs such as ZeroBounce that only take it there; the key is not kept in the node), JSON / form / raw bodies, timeout, Never Error. Response Format "File" stores a download. Private and local addresses are blocked |
| RSS Read         | Read the items of an RSS or Atom feed; the following nodes run once per item |
| Web Search       | Search the web with Tavily, Brave Search or your own SearXNG server; titles, links and snippets. Also an AI Agent tool. See "Web Search and Read Web Page" |
| Read Web Page    | Fetch a page and return its main content as clean Markdown or text, cut to a length you set. Also an AI Agent tool. Private and local addresses are blocked |
| Browser          | Open a page in a real browser: Get Page Content (pages that need JavaScript), Take Screenshot, or Run Steps (click, type, select, submit). A hosted browser with your own key, or the self-hosted server's own. Every account |
| Transcribe Audio | Turn a voice message or audio file into text with OpenAI Whisper, Groq Whisper or any OpenAI-compatible server. See "Audio" |
| Text to Speech   | Turn text into spoken audio with OpenAI TTS or an OpenAI-compatible server; the result is a file |
| Render Video     | A finished video (Reel, Short, YouTube) from a template or a JSON description, rendered by Creatomate or JSON2Video with the customer's own API key; waits until it is ready. See "Render Video" |
| Image Generation | Create a picture from a prompt with OpenAI (gpt-image-1, DALL·E 3) or an OpenAI-compatible server; the result is a file. See "Image Generation" |
| Data Table       | Built-in storage: rows by key in a named table, for "already contacted" lists and agent state. No credential. See "Data Table" |
| Respond to Webhook | Answer the HTTP request that started the workflow (JSON, text, redirect, status code, headers) |
| Webhook Callback | POST the workflow's data to another URL                                   |
| Execute Workflow | Run another workflow and use its result; also works as an AI Agent tool   |
| SSH              | Run a command on your own server and get its output and exit code. Self-hosted and managed servers only |
| JavaScript Code  | Execute custom JavaScript in an isolated QuickJS (WebAssembly) sandbox    |
| Set Variable     | Store reusable variables                                                  |
| Filter           | Stop the current branch unless a condition is true                        |
| IF               | Route to a True or False output based on one or more conditions           |
| Switch           | Route to one of several outputs based on ordered rules, with a fallback   |
| Merge            | Join branches back into one path; optionally append or join two lists     |
| Loop             | Run the connected nodes once for every item in a list                     |
| Stop and Error   | Fail the workflow with your own message                                   |
| Delay            | Pause workflow                                                            |
| Wait             | Pause for a time, until a date, or until the execution's resume URL is called; timeout that continues or fails; cancellable |
| Send and Wait for Approval | Ask a person to approve or reject (in the app, by email, Slack, Telegram or WhatsApp) and continue through the Approved or Rejected output |
| Form             | The next page of a multi-step hosted form; the workflow waits until it is submitted |
| Date & Time      | Get current time, format, manipulate, or compare dates                    |
| Text Formatter   | Transform, clean, or extract text strings (Uppercase, Replace, Regex)     |
| Calculator       | Perform mathematical operations on numbers or variables                   |

## Data transformation

| Node              | Description                                                              |
| ----------------- | ------------------------------------------------------------------------ |
| Edit Fields       | Set, keep, remove and rename fields (`name (type) = value` per line). After a list node it reshapes every item, like a map |
| Split Out         | Turn a list inside your data into separate items                         |
| Aggregate         | Combine a field from many items into one list; ends a per-item section   |
| Sort              | Order the items of a list by a field                                     |
| Limit             | Keep only the first or last items                                        |
| Remove Duplicates | Remove items that repeat an earlier item                                 |
| Summarize         | Count, sum, average, min, max per group, like a pivot table              |

## Data Table

Simple built-in storage, like n8n's Data tables: named tables of rows per account, each row found by its **Key**.

| Operation | Output |
| --------- | ------ |
| Insert or Update Row | `{ table, key, created, data }`. **Row Data** is a JSON object; an existing row keeps the fields it does not name |
| Get Row | `{ found, data, updatedAt }`; `found: false` and `data: null` when there is none |
| Check Row Exists | `{ exists }`. Put an IF after it to skip people you already contacted |
| Delete Row | `{ deleted }` |
| List Rows | `{ rows, count }`, newest change first, up to Limit (100 by default, 1,000 at most) |

* A table is created the first time a row is written; reading one that does not exist is not an error. The same name in another workflow is the same table.
* Keys are trimmed, and email addresses compared in lower case. Limits: 50 tables per account, 10,000 rows per table, 16 KB per row, 500 characters per key, 100 per table name.
* **Settings → Workspace → Data tables** lists the tables with their row counts and shows the rows (searchable by key) with a delete button per row and per table.
* As AI Agent tools: Get Row, Check Row Exists and List Rows are Read, Insert or Update is Write, Delete Row is Dangerous. Agent state: Key `{{sessionId}}`, Row Data `{"step": "asked_budget"}`.
* Stored in the app's database (`data_table`, `data_table_row`), with the account's other data.

## Image Generation

Creates a picture from a text prompt, for social posts and product images.

* **Providers** (Operation): **OpenAI** with an OpenAI credential (gpt-image-1 when Model is empty; `dall-e-3` works too), or **OpenAI-compatible (custom base URL)** with a Chat Model API Key credential, for any server with `/images/generations`. A custom URL goes through the SSRF guard.
* **Fields:** Prompt (up to 4,000 characters), Size (square, landscape, portrait or auto; DALL·E 3 gets its nearest size), Quality (auto, low, medium, high; on DALL·E 3 high is "hd"), File Name.
* **Result:** `{{image.file}}`, a workflow file (PNG, JPEG or WebP, as the API sent it) for the Instagram / Facebook Post node, a WhatsApp or Telegram File field, Google Drive or an email attachment; also `model`, `prompt` and the API's `revisedPrompt` when it gives one. Same size limit and retention as other files.
* Each picture is billed by the provider per image, not per token, so it is not in the AI usage figures.

## Files

Files do not travel inside the workflow data. A node that makes or fetches a file stores it and puts a reference in its result: `{ id, fileName, mimeType, size, url }`. To use the file in another node, type its variable into that node's **File** field, for example `pdf.file` or `myApiCall.httpResponse.file`. The `url` is a download link for the signed-in owner.

| Node              | Description                                                              |
| ----------------- | ------------------------------------------------------------------------ |
| PDF Generator     | Make a PDF from text with headings (`#`), bullets (`-`) and rules (`---`). Supports Latin, Cyrillic, Greek, Arabic, Urdu and Persian text, including right-to-left layout and mixed lines |
| Convert to File   | Turn a list into an Excel (XLSX) or CSV spreadsheet, any value into JSON, or text into a text file |
| S3 Storage        | Files in the customer's own S3-compatible bucket (Amazon S3, Cloudflare R2, Backblaze B2, Wasabi, DigitalOcean Spaces, MinIO): upload, download, list, delete, and links. See "S3 Storage" |
| Extract from File | Read a file back into workflow data: the rows of an Excel or CSV sheet (which continue as items), the text of a PDF or Word (DOCX) file, JSON, or plain text |

Files come from PDF Generator, Convert to File, Google Drive (Download) and HTTP Request (Response Format: File). They can be:

* attached to an email with Gmail, Email (SMTP), Resend or SendGrid (the **Attachments** field takes several, comma-separated)
* sent as a document with Telegram (**Attach File**) or WhatsApp (**Send File**; pictures, video and audio show inline)
* uploaded to Google Drive
* read with Extract from File

The PDF Generator uses the fonts built into PDF readers for plain Latin text and switches to the bundled Noto fonts in `assets/fonts` for other scripts. Text in Arabic script looks right on the page, but copying or searching it inside the PDF is unreliable.

Limits: 10 MB per file (`MAX_FILE_SIZE_MB`), 200 MB stored per user (`MAX_USER_STORAGE_MB`), and files are deleted after 7 days (`FILE_RETENTION_DAYS`).

**Download links.** The `url` of a file reference is a signed link, `/api/files/<id>?expires=...&signature=...`. It works for 15 minutes for anyone who has it, without signing in, so a workflow can hand a file to another service. After that it answers `403`; the signed-in owner can still open it, and every node that loads the file gets a fresh link. Files are always sent as downloads (`Content-Disposition: attachment`), with their stored type and `X-Content-Type-Options: nosniff`, so a file a workflow made is never shown as a page of the app.

**Limits when reading files** (Extract from File). A file over a limit fails the node with a message that says which one:

| File | Limit | Setting |
| ---- | ----- | ------- |
| Excel (XLSX), Word (DOCX) | Unpacks to at most 50 MB, and has at most 2,000 parts. Checked by unpacking with a cap before the file is opened, so a "zip bomb" is refused | `MAX_UNCOMPRESSED_FILE_MB`, `MAX_ZIP_ENTRIES` |
| PDF | The first 200 pages are read (`<name>.truncated` is true when there were more; `<name>.pages` is the real count), within 20 seconds | `PDF_MAX_PAGES`, `PDF_EXTRACT_TIMEOUT_SECONDS` |
| CSV | At most 10,000 rows; the node's **Max Rows** field can lower it. `<name>.truncated` is true when the file had more | `CSV_MAX_ROWS` |
| Excel (XLSX) | The first 5,000 rows of the sheet | |

## Audio

Two nodes that speak the OpenAI audio API, and voice messages on the two chat triggers.

* **Providers** (each node's Operation): **OpenAI**, **Groq**, or **OpenAI-compatible (custom base URL)** for any service or self-hosted server that offers the same endpoints. OpenAI uses an OpenAI credential; Groq and custom servers use a "Chat Model API Key" credential. A custom base URL goes through the SSRF guard: a server on a private network has to be on `PRIVATE_NETWORK_ALLOWLIST`.

**Transcribe Audio** (`/audio/transcriptions`)

* **File:** a file variable holding audio: `telegram.voice`, `whatsapp.voice`, a Form Trigger upload, an HTTP Request download. MP3, M4A, WAV, OGG, WebM, FLAC or MP4, up to the workflow file size limit.
* **Model:** `whisper-1` on OpenAI and `whisper-large-v3-turbo` on Groq when left empty; required for a custom server.
* **Language** (optional, a code such as `en`, `ur`, `ar`) makes the result more accurate; **Hint** (optional) helps with names and unusual words.
* **Result:** `{{transcript.text}}`, and `language` and `duration` when the server reports them.

**Text to Speech** (`/audio/speech`)

* **Text** up to 4096 characters, a **Model** (`tts-1` on OpenAI when left empty; required for Groq and custom servers), a **Voice** (`alloy` when left empty) and a **Format**: MP3, Opus (an Ogg file, the format of voice messages) or WAV.
* **Result:** a file reference at `{{speech.file}}`, stored like every other workflow file (same size limit and storage quota, removed after the retention period). Use `speech.file` in a Telegram or WhatsApp node's File field or in an email's Attachments.

**Voice messages and images on the Telegram and WhatsApp triggers**

* **Telegram Trigger:** a voice message (or audio file) is downloaded with the trigger's bot credential and added to the data as a file: `{{telegram.voice}}`, with its `duration`.
* **WhatsApp Trigger:** has a new, optional **WhatsApp Credential**. With it selected, a voice message is downloaded and added as `{{whatsapp.voice}}`. Without it everything works as before and text messages need nothing.
* **Images:** a photo (or a picture sent "as a file") is downloaded the same way and added as `{{telegram.image}}` / `{{whatsapp.image}}`, ready for an **Analyze Image** node's File field, Google Drive upload or an email attachment. Telegram sends a photo in several sizes; the largest one under the file size limit is taken. The caption stays where it was (`{{whatsapp.text}}`, the update's `caption`) and is also `{{chatInput}}`, so an AI Agent reads it. Errors are at `{{telegram.imageError}}` / `{{whatsapp.imageError}}`.
* **A payment screenshot check:** WhatsApp Trigger → IF `{{whatsapp.image.id}}` is not empty → Analyze Image (File `whatsapp.image`, "Is this a bank transfer receipt? Give the amount and reference") → Google Sheets **Lookup Row** on the order → WhatsApp reply.
* A voice message that cannot be fetched (no credential, larger than the file size limit, a download error) does not fail the run: the message still arrived, and `{{telegram.voiceError}}` / `{{whatsapp.voiceError}}` says why there is no file.
* **A voice bot:** Telegram Trigger → Transcribe Audio (File `telegram.voice`) → AI Agent (Source for Prompt "Define below", Prompt `{{transcript.text}}`) → Text to Speech (Text `{{aiAgentOutput.output}}`, Format Opus) → Telegram (File `speech.file`). The Telegram node sends the audio as a file, not as a voice note. A voice message has no text, so `{{chatInput}}` is empty for it: the agent's prompt has to come from the transcript. For a bot that takes both, put an IF on `{{telegram.voice.id}}` first.
* Transcription and speech are billed by the provider per minute or per character, not per token, so they are not in the AI usage and cost figures. As AI Agent tools both nodes count as Read.

## Web Search and Read Web Page

Two nodes that bring the web into a workflow. Both work as ordinary steps and as **AI Agent tools**: connect them to an agent's Tools port and let the agent fill in the query or the address with `{{$fromAI "query"}}` / `{{$fromAI "url"}}`. They count as Read tools, so they need neither "Allow dangerous tools" nor approval.

**Web Search**

* **Providers** (the node's Operation): **Tavily** and **Brave Search**, each with an API key credential of its own, and **SearXNG**, your own server, with its address typed into the node and no credential. SearXNG needs its JSON output switched on (`json` under `search.formats` in its `settings.yml`); a server on a private network also has to be on `PRIVATE_NETWORK_ALLOWLIST`.
* **Result:** `{{search.results}}`, a list of `{ title, url, snippet }`, plus `{{search.count}}`. The three providers come back in the same shape. Connect a Split Out node to handle the results one by one.
* **Max Results** (default 5, up to 20) and **Max Characters Per Result** (default 500): each snippet is cut to that length.

**Read Web Page**

* **Built-in reader** (default, no account): downloads the page and keeps its main content: the `<article>` or `<main>` if there is one, otherwise the block with the most real text. Menus, headers and footers, sidebars, cookie banners, share buttons, comments, scripts and hidden elements are left out. Output is Markdown (headings, lists, links with full addresses, bold, code, quotes, tables as rows) or plain text.
* **Jina Reader** and **Firecrawl** (optional, each with its own credential): for pages that build their content with JavaScript, which the built-in reader sees as empty. The built-in reader says so when it finds no text.
* **Result:** `{{page.content}}`, `{{page.title}}`, `{{page.description}}`, `{{page.url}}` (after redirects), `{{page.truncated}}` and `{{page.length}}` (the length of the whole page).
* **Max Characters** (default 8000, up to 100000): the text is cut to that length, at the end of a word, and ends with a note that it was cut, so a model reading it knows there was more. Web pages can be very long, and every character is paid for again as model input; this is the setting that controls that cost.
* **SSRF guard:** the page, and every redirect on the way, goes through the same guard as the HTTP Request node, so private, local and cloud-metadata addresses are refused. The address is also checked before it is handed to Jina Reader or Firecrawl. A download stops at 3 MB and after 20 seconds, and only web pages and text are read (a PDF or image address is refused with a pointer to the HTTP Request node).
* The built-in reader is deliberately small: no JavaScript, no login, no paywalls, and it reads a page as the server sent it. It announces itself as `RXJ-PageReader`; some sites refuse automated readers.
* What a page says is data. As an agent tool the text is handed to the model inside the same `<tool_result>` block as every other tool result, marked as untrusted.

## Browser

A real Chrome, for what the Read Web Page node cannot do: pages that build their content with JavaScript, pages that need a click or a form first, and screenshots. Executor: `src/features/executions/components/apps/browser.ts`; connection and safety: `src/lib/browser.ts`; the steps: `src/lib/browser-steps.ts`.

| Operation | What it does | Result |
| --------- | ------------ | ------ |
| Get Page Content | Opens the URL, waits until the page is quiet (and for **Wait For Element**, if set), and returns its main text like Read Web Page | `{{browser.content}}`, `.title`, `.description`, `.url` (after redirects), `.truncated`, `.length`; with **List Clickable Elements**, `.elements`: the visible links, buttons and form fields, each with a CSS `selector` (up to 60) |
| Take Screenshot | Opens the URL and captures it as a PNG, the visible part or (**Full Page**) all of it | `{{browser.file}}`, a workflow file, plus `.url` and `.title` |
| Run Steps | Opens the URL, then runs **Steps** in order, then returns the page's text; **Screenshot At The End** adds `{{browser.file}}` | the same as Get Page Content |

**Steps** are a JSON list, for example:

```json
[
  {"action": "type", "selector": "#email", "text": "{{json.email}}"},
  {"action": "click", "selector": "button[type=submit]"},
  {"action": "waitForNavigation"}
]
```

Actions: `goto` (url), `click` (selector), `type` (selector, text), `select` (selector, value), `press` (key: Enter, Tab, Escape, Backspace, Delete, Space, the arrows, PageUp/PageDown, Home, End), `waitFor` (selector), `waitForNavigation`, `wait` (ms, at most 10000) and `scroll`. Selectors are CSS selectors. At most 30 steps. `{{...}}` is filled in after the JSON is read, so a value with quotes in it cannot break the list. A step that fails stops the node with its number ("step 2 (click) failed: ..."). A `waitForNavigation` right after a click or key press starts listening before that step acts, so a page that loads very fast is not missed.

**Steps an AI Agent writes.** Connect the node to an AI Agent's Tools port with Run Steps and make the whole Steps field `{{$fromAI "steps" "The browser actions as a JSON list"}}`. The model is then told the format and writes the list itself, for example to log in and open a page. Give the agent a second Browser tool with Get Page Content and **List Clickable Elements** on, so it reads the real selectors first instead of guessing them. The browser starts fresh on every call, so the model repeats a login in each list. What the model writes is read as it is and never rendered again: a `{{...}}` it copied from a page is typed as text, not run. Run Steps stays a dangerous tool, so "Allow dangerous tools" must be on; turning on approval for it (see "Human approval for tools") lets a person check each list of actions first.

**Where the browser comes from.** RXJ never starts a browser itself (Vercel cannot run one):

* **A Browser credential** (type "Hosted Browser"): the `wss://` connection address of a hosted browser with your key in it, e.g. Browserless `wss://production-sfo.browserless.io?token=KEY`, Browserbase `wss://connect.browserbase.com?apiKey=KEY` or Steel `wss://connect.steel.dev?apiKey=KEY`. Only `wss://` addresses on public hosts are accepted. This is what the hosted app uses; the browser service bills you.
* **No credential:** `BROWSER_CDP_URL`, a browser the server's operator runs. The self-hosted setup has one built in: the `browser` container (`chromedp/headless-shell`, MIT license), reachable only by the app.

**Safety**

* Every request the page makes (the page, every redirect, scripts, images, XHR) goes through the same SSRF guard as the HTTP Request node, so private, local and cloud-metadata addresses are refused, with `PRIVATE_NETWORK_ALLOWLIST` as the only exception. `file:`, `chrome:` and other schemes are refused; `data:`, `blob:` and `about:` work.
* On a self-hosted server the browser container is on a network of its own with only the app, not with Postgres, Valkey or Inngest, and has no published port.
* Each run gets a new, empty browser context (no cookies or storage from other runs), and downloads are switched off.
* **Timeout (seconds)**, 5 to 120 (default 30), covers the whole node; the text is cut to **Max Characters** (default 8000).
* As an AI Agent tool, Get Page Content and Take Screenshot are Read tools. Run Steps is a **dangerous** tool, because it can log in and submit forms: it needs "Allow dangerous tools". The steps are the workflow's own; the model only fills in what the workflow lets it (for example the URL with `{{$fromAI "url"}}`).
* Open to every account (the browser is the user's own hosted one, or the self-hosted server's).
* Not built yet: logging in with saved cookies, file uploads into forms, and one browser kept open across several tool calls.

## Apps and databases

| Node             | Description                                                               |
| ---------------- | ------------------------------------------------------------------------- |
| Google Sheets    | Append Row, Get Rows (with an optional filter), Lookup Row, Update Row and Append or Update Row (upsert by a key column). Google account or service account. See "Google Sheets rows" |
| Google Calendar  | Create, update, delete and list events (Google account or service account). **List Events** returns every event between two times and `isFree`, so a booking bot can check a slot before it books it. See "Google Calendar: List Events" |
| Google Drive     | Search, upload, download, create folder, delete. Google Docs and Slides download as PDF, Sheets as CSV |
| Gmail            | Send (with file attachments), reply, search, get and mark messages as read. A reply stays in the thread: to a message you received it goes to its sender, to a message you sent yourself (a follow-up) it goes to the people that message was sent to, with its CC only when **CC of a Message You Sent** is set to Keep |
| Notion           | Create pages, query databases                                             |
| GitHub           | Create issues, comment on issues, list issues, read a repository          |
| Airtable         | List, create, update and delete records. List Records returns one page (50 by default, 100 at most); with **Return All** it follows Airtable's pages up to **Max Records** (1000 by default, 10,000 at most, and 3 MB). Its output then has `truncated` (true when the table had more) and a `warning` text when the list was cut or is longer than `MAX_ITEMS_PER_NODE`, the most items a node after Split Out handles |
| Jira             | Create issue, get issue, search with JQL, add comment (Jira Cloud)        |
| HubSpot          | Create, get, update and search contacts; create deals                     |
| Salesforce       | Query with SOQL, and create, get, update and delete records of any object |
| Shopify          | Orders, products, customers, inventory levels and abandoned checkouts (see "Shopify and WooCommerce") |
| WooCommerce      | Orders, order notes, products and customers through the REST API           |
| WordPress        | Create, update, get and list posts and pages; upload media; list categories and tags. Application password. See "WordPress" |
| Reddit           | Search a subreddit (or all of Reddit), a subreddit's new posts, a post with its comments. Read-only, the customer's own Reddit app. See "Reddit and Hunter.io" |
| Hunter.io        | A company's emails by domain, a person's email by name, Email Verifier, credits left. See "Reddit and Hunter.io" |
| Google Search Console | Search Analytics (clicks, impressions, CTR, position by query, page, country, device, date), Inspect URL (indexed or not), List Sites, List Sitemaps. Read-only; Google account or service account. See "Google Search Console" |
| Postgres         | Run parameterised SQL, select rows, insert rows. Expressions go in Query Parameters, not in the query text |
| MySQL            | Run parameterised SQL, select rows, insert rows (MySQL and MariaDB). Same rule for expressions |

---

## WordPress

Posts, pages and media of a WordPress site through its REST API (`/wp-json/wp/v2`), for publishing AI-written articles and keeping a blog up to date. Executor: `src/features/executions/components/apps/wordpress.ts`.

| Operation | What it does | Result |
| --------- | ------------ | ------ |
| Create Post | A post or a page (**Post Type**) with Title, Content (HTML or text), Excerpt, **Status** (Draft by default; Publish, Pending review, Private, Scheduled with a Publish Date), Slug, Category IDs, Tag IDs and Featured Image ID | `{{wordpress.id}}`, `.link`, `.status`, `.slug`, `.title`, `.excerpt`, `.date`, `.modified`, `.featuredMedia`, `.categories`, `.tags`, and the whole answer at `.post` |
| Update Post | The same fields, by **Post ID**; only what is filled in is sent. **New Status** is "Leave as it is" by default, so an update never unpublishes a post | the same |
| Get Post | One post or page, as the editor sees it (`context=edit`) | the same |
| List Posts | Newest first, with an optional Search and Status (Published by default, or Any, Draft...), up to Limit (10, at most 100) | `{{json wordpress.items}}`, `{{wordpress.count}}` |
| Upload Media | A workflow file (an Image Generation picture, a download, a form upload) into the media library, with an optional Title and Alt Text | `{{wordpress.id}}` (use it as Featured Image ID), `.url`, `.link`, `.mimeType` |
| List Categories, List Tags | Their ids and names, with an optional Search | `{ items: [{ id, name, slug, count }], count }` |

* **Credential:** "WordPress": `username:application password`. Make one in WordPress under Users > Profile > **Application Passwords** (WordPress 5.6 or newer); it is not the login password, and it can be revoked there at any time. The spaces WordPress shows in it are optional. The user needs the Author role to write their own posts, Editor for others' posts and pages.
* **Site URL** is the site's `https` address (a site in a folder works: `https://example.com/blog`); `http` is refused, because the password goes with every request in an `Authorization` header. A redirect is not followed: the error names where the site pointed. Requests go through the SSRF guard, answers are limited to 3 MB and a media upload to the workflow file size limit.
* **Additional Fields (JSON)** is merged into what Create and Update send, in WordPress's own names (`comment_status`, `parent` for a page, `meta` for fields a plugin registered for the REST API).
* WordPress's error reason is shown without its HTML, with a hint for the usual ones: no permission (the user's role) and a rejected password (some hosts strip the `Authorization` header; their support has to allow it).
* As AI Agent tools, Get Post and the lists are "read"; Create, Update and Upload Media are "write", so they ask for approval by default. Keep AI-written posts as Draft, or put a Send and Wait for Approval with Editable Fields before Create Post.
* Not built: deleting posts, comments, users, custom post types other than posts and pages, and WordPress.com sites without an application password.

## Google Search Console

How a site does in Google Search, for SEO reports and alerts. Read-only: the node asks for `webmasters.readonly` and cannot change a property. Executor: `src/features/executions/components/apps/search-console.ts`.

| Operation | What it gives |
| --------- | ------------- |
| Search Analytics | The top rows by clicks for a date range, grouped by **Group By** (query by default; also page, country, device, date, searchAppearance, several comma-separated), with optional filters: Only Queries Containing, Only Pages Containing, Only Country (`pak`), Only Device. `{{json searchConsole.rows}}`: each row has a field per dimension plus `clicks`, `impressions`, `ctr` (0 to 1) and `position`; `{{searchConsole.count}}`; `{{searchConsole.totals}}` (clicks, impressions, ctr and the position weighted by impressions, like Search Console's own) |
| Inspect URL | For one page of the property: `indexed` (true when Google's verdict is PASS), `verdict`, `coverageState` ("Submitted and indexed", "Crawled - currently not indexed"...), `indexingState`, `lastCrawlTime`, `googleCanonical`, `userCanonical`, `robotsTxtState`, `pageFetchState`, `mobileUsability`, `link` (the report in Search Console) |
| List Sites | The properties the credential can open, with `permissionLevel` |
| List Sitemaps | Each sitemap's `path`, `lastSubmitted`, `lastDownloaded`, `isPending`, `errors`, `warnings` |

* **Site** is the property exactly as Search Console names it: `https://example.com/` (a trailing slash is added) or `sc-domain:example.com`; a bare `example.com` is taken as the domain property. Inspect URL's **Page URL** has to be inside it.
* **Dates:** `2026-11-01`, `N days ago`, `yesterday` or `today`. Empty End Date is three days ago (Google's data is final about three days later), empty Start Date is 28 days before End Date. Rows: 100 by default, at most 1000.
* **Authentication** (a setting on the node):
  * **Google account**: the "Google account" credential ("Sign in with Google"). Its scopes now include `webmasters.readonly`, so a credential connected before this node existed gets "insufficient authentication scopes" until it is connected again; the error says so. The Google Cloud OAuth app needs the scope added to its consent screen, and Google's verification for it before people outside the test users can sign in with it.
  * **Service account**: a new "Google Search Console (service account)" credential, entered like the Sheets one (project id, client email, private key). Enable the Search Console API in that Google Cloud project and add the service account's email as a user of the property (Search Console > Settings > Users and permissions). No consent screen and no verification.
* Errors name the cause: a missing scope (connect again), no access to the property (add the account or service account as a user, write the Site exactly), an expired sign-in.
* As an AI Agent tool every operation is "read".
* Not built: submitting or deleting sitemaps and requesting indexing (they need the full `webmasters` scope), and Google Analytics.

## LinkedIn

Posts on LinkedIn through the Posts API (`https://api.linkedin.com/rest/posts`), as the member who connected the credential or as a Company Page they administer. Executor: `src/features/executions/components/apps/linkedin.ts`; sign-in: `src/lib/linkedin-oauth.ts` and `src/app/api/oauth/linkedin/`.

| Operation | What it posts |
| --------- | ------------- |
| Create Post | Text (required, up to 3000 characters) |
| Share Link | A link with its preview card (Link, optional Link Title and Link Description), and optional text |
| Post With Image | A JPEG, PNG or GIF up to 8 MB (a public https address or a file variable) with optional Alt Text and text. The picture is uploaded first (`/rest/images?action=initializeUpload`, then a PUT to the upload address LinkedIn gives, which must be on `linkedin.com`), in a step of its own |

* **Post As:** Me (the default; `urn:li:person:<id>`) or **A Company Page** by its number (`urn:li:organization:<id>`). A page needs the Community Management API scopes on the credential; without them the node says what to do (approval, `LINKEDIN_ORGANIZATION_POSTS=true`, Reconnect). **Visibility:** Anyone, or Connections only for profile posts.
* **Text is shown as written.** LinkedIn's post text is a small markup language in which `( ) [ ] { } < > @ # * _ ~ | \` mean something; unescaped, they cut a post short or make LinkedIn refuse it. Every one is escaped with a backslash, and a `#word` at the start or after a space becomes a real hashtag (`{hashtag|\#|word}`).
* **The result** is `{{linkedin.id}}` (the post's urn, from the `x-restli-id` header) and `{{linkedin.url}}` (`https://www.linkedin.com/feed/update/<urn>/`), with `author` and, for a picture, `image`.
* **Connecting.** Credentials > New credential > **LinkedIn Account** > **Connect LinkedIn** signs in with LinkedIn (OAuth, the state checked against a cookie and the signed-in user, like Salesforce). The callback trades the code for a token, reads the member's id from `/v2/userinfo` and stores the token, its expiry, the id, the name and the granted scopes, encrypted. Only workspace owners and admins can connect.
* **60 days.** LinkedIn's access tokens last 60 days and refresh tokens are only for LinkedIn's approved partners. After the expiry the node fails before calling LinkedIn with "the LinkedIn sign-in expired on <date> ... press Reconnect". The credential's edit page has **Reconnect LinkedIn**, which renews that same credential (checked: a LinkedIn credential of the workspace), so the workflows that use it keep working. It is in the audit log as "reconnected".
* **Errors** name the fix: 401 (reconnect), 403 (the app's products, page admin), an unsupported API version (`LINKEDIN_API_VERSION`), and LinkedIn's refusal of the same text twice.
* As an AI Agent tool every operation is "write": it asks for approval by default.
* Not built: videos, documents, polls, mentions of people or companies (an `@` is shown as text), scheduled posts, comments, and reading posts or analytics.

## S3 Storage

Files in a bucket of the customer's own, for what does not fit a workflow file (10 MB) and for links that other services fetch, such as the video of a Reel. Executor: `src/features/executions/components/apps/s3-storage.ts` (Amazon's `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`); provider presets and checks: `src/lib/s3-options.ts`.

| Operation | What it does | Result |
| --------- | ------------ | ------ |
| Upload File | A file variable into the bucket, under **Key** (empty: the file's name; the same key replaces the file) | `{{storage.key}}`, `.size`, `.etag`, and with a Public Base URL `.url` |
| Get Link | A signed download link for **Link Works For** minutes (60 by default, at most 10080 = 7 days). The file is checked to exist first | `{{storage.url}}`, `.expiresAt`, and with a Public Base URL `.publicUrl` |
| Download File | A file from the bucket as a workflow file; refused before downloading when it is larger than the workflow file limit | `{{storage.file}}`, `.size` |
| List Files | Keys with an optional prefix, up to Limit (100, at most 1000) | `{{json storage.items}}` (`key`, `size`, `lastModified`, `url`), `.count`, `.truncated` |
| Delete File | Removes one key | `{ deleted: true }` |

* **Credential** "S3-compatible Storage": **Provider** (Amazon S3, Cloudflare R2, Backblaze B2, Wasabi, DigitalOcean Spaces, Other S3-compatible), **Endpoint** (filled in from the provider, except for AWS, where the region decides), **Region** (`auto` for R2), **Access Key ID** and **Secret Access Key**, stored together and encrypted. The form tells where each provider makes keys. The endpoint must be `https`, without a placeholder left in it, and is checked by the SSRF guard before every call; a MinIO on a self-hosted server's own network has to be on `PRIVATE_NETWORK_ALLOWLIST`. "Other S3-compatible" uses path-style addresses.
* **Public Base URL** (optional): the address of a public bucket (an R2 public bucket or custom domain, a CDN). The result then also has a lasting link: the base plus the key, each part encoded.
* **For Reels and big videos:** upload the video (or put it there yourself), then **Get Link** and use `{{storage.url}}` as the Video of the Instagram / Facebook Post node. The link is signed with the keys; the secret key is never in it.
* Errors name the cause: no such bucket or key, access denied (the key's permissions), a wrong key or one for another endpoint, a bucket in another region.
* As AI Agent tools: Download, List and Get Link are "read", Upload "write", Delete "dangerous".
* Not built: copying and moving, multipart uploads of files larger than a workflow file from a URL, and setting a file's public access.

## YouTube

The connected channel's videos and comments through the YouTube Data API v3 (`googleapis`). Executor: `src/features/executions/components/apps/youtube.ts`; sign-in: `src/lib/youtube-oauth.ts` and `src/app/api/oauth/youtube/`.

| Operation | What it does | Result |
| --------- | ------------ | ------ |
| Upload Video | A video from a public https link (an S3 Storage Get Link, a CDN) or a file variable, up to 512 MB, with Title (required, 100 characters), Description (5000), Tags (500 together), **Privacy** (Private by default, Unlisted, Public), optional **Publish At** (scheduled: uploaded as Private, YouTube makes it public then), Category (People & Blogs by default), Made For Kids (YouTube requires the answer) and Notify Subscribers | `{{youtube.id}}`, `.url`, `.title`, `.privacyStatus`, `.uploadStatus`, `.channelId` |
| Update Video Details | Title, Description, Tags, **New Privacy** ("Leave as it is" by default) and Publish At of a video. YouTube replaces the whole snippet, so the video is read first and what is not filled in is sent as it was; category and made-for-kids are kept | the video |
| Set Thumbnail | A JPEG or PNG up to 2 MB as the video's thumbnail (needs a verified channel) | `.thumbnail` |
| Get Video | One video with its details and `views`, `likes`, `comments` | the video |
| List My Videos | The channel's newest uploads, up to Limit (25, at most 50), with the same fields. Read from the channel's uploads playlist (1 quota unit) rather than a search (100) | `{{json youtube.items}}`, `.count` |
| List Comments | The newest comment threads of one video, or of the whole channel when Video ID is empty | `{{json youtube.items}}`: `commentId`, `videoId`, `author`, `authorChannelId`, `text`, `likes`, `replies`, `publishedAt` |
| Reply to Comment | A reply under a comment, by its `commentId` | `.replyId` |

* **Video ID** takes the 11-character id or any of YouTube's addresses (`watch?v=`, `youtu.be/`, `shorts/`, `embed/`, `live/`).
* **Credential** "YouTube Channel": **Connect YouTube** is a Google sign-in of its own, asking only for `youtube.upload` and `youtube.force-ssl` (with `openid email`), so the "Google account" credential for Gmail, Sheets and Drive does not change and its users are never asked for YouTube. It uses the same Google OAuth client; add `<app URL>/api/oauth/youtube/callback` to its authorised redirect URIs and enable the **YouTube Data API v3** in the project. The callback checks the state and the user, refuses a sign-in where either YouTube permission was unticked, and stores the refresh token with the channel's id and title (a Brand Account channel is picked on Google's screen; an account without a channel is told to make one). Admins only. **Reconnect YouTube** on the credential renews it in place.
* **Google's audit.** Until the Google Cloud project has passed Google's audit for the YouTube API, YouTube locks every video it uploads as private. Everything else works at once.
* **Quota.** A project has 10,000 units a day; an upload costs 1,600, most reads 1. The error says so when it is used up.
* **Size and time.** One upload is one step, which may take 300 seconds on the hosted app: at most 512 MB, streamed from the link to YouTube without being stored. A self-hosted server has no such step limit, but the 512 MB limit is the same.
* Errors name the fix: a removed sign-in (Reconnect), a missing permission, the quota, the daily upload limit, an unverified channel's thumbnail.
* As AI Agent tools: Get Video and the lists are "read"; Upload, Update, Set Thumbnail and Reply are "write".
* Not built: a trigger for new comments (the RSS Feed Trigger with `https://www.youtube.com/feeds/videos.xml?channel_id=<id>` sees new videos), playlists, captions, deleting videos or comments, and analytics.

## Render Video

A finished MP4 from a template or a JSON description, for Reels, Shorts and YouTube. One node with two providers (the node's Operation), each with the customer's own account and an API key credential. Executor: `src/features/executions/components/apps/render-video.ts`.

| Provider | Make It From: a template | Make It From: a JSON description |
| -------- | ------------------------ | -------------------------------- |
| **Creatomate** (`POST https://api.creatomate.com/v1/renders`, `Authorization: Bearer`) | **Template ID** (the template's UUID, from Use template > API Integration) and **Template Values**, one `Element.property: value` per line (`Title.text: {{article.title}}`, `Photo.source: {{image.url}}`), sent as `modifications` | **Video JSON**: a Creatomate `source` object |
| **JSON2Video** (`POST https://api.json2video.com/v2/movies`, `x-api-key`) | **Template ID** and **Template Values**, one `variable: value` per line, sent as `variables` | **Movie JSON**: a movie with `scenes` (and resolution, voices, subtitles) |

* **Template Values** lines are split at the first colon before the values are filled in, so a value may hold colons or come from an expression. In the JSON modes, put workflow text in with `{{json variable}}`: quotes in it cannot break the JSON.
* **Waiting.** The render is started in a step of its own (a retry never pays for a second render), then its status is read every 15 seconds in steps of their own, sleeping in between (`step.sleep`), for up to 20 minutes. Both services' answers are read into one state: working, done (with the video's address) or failed (with the service's reason). As an AI Agent tool there are no steps to sleep in, so it waits in place for a minute at most. When the 20 minutes pass, the error gives the render's id: it goes on at the service.
* **The result** is `{{video.url}}` (the MP4 at the service; https only), `.id` and `.provider`. **Save As File** (off by default) also downloads it as a workflow file, `{{video.file}}`, when it is at most the workflow file size (10 MB); a bigger video fails with advice to use the link.
* Use `{{video.url}}` as the Video of an Instagram / Facebook Post (Reel) or a YouTube Upload. The services keep rendered files for a limited time: to keep a video, save it as a file and upload it with S3 Storage.
* Errors name the fix: a refused API key, no render credits left, the service's own message for a bad template or source.
* As an AI Agent tool it is "write": a render costs money, so it asks for approval by default.
* The Platform guide's chapter **Videos and social media automation** walks a customer through both providers and has ready recipes (daily Reel, faceless YouTube video, one video everywhere, answering comments).
* Not built: Shotstack, rendering on the server itself with FFmpeg, and webhooks from the services instead of checking.

## Reddit and Hunter.io

Two nodes for finding leads, with the Platform guide chapter **Lead generation** (a Reddit monitor recipe, email enrichment, and rules for outreach). Executors: `src/features/executions/components/apps/reddit.ts` and `hunter.ts`.

**Reddit** (read-only, `https://oauth.reddit.com`)

| Operation | What it does |
| --------- | ------------ |
| Search Posts | Reddit's search in one subreddit, several (`smallbusiness+entrepreneur`) or all of Reddit, with Sort (newest by default) and From The Last (hour to all time) |
| New Posts in a Subreddit | The newest posts |
| Get Post with Comments | One post (by id, `t3_` id or address) and its newest comments |

* Results: `{{json reddit.items}}`, each `{ id, title, text, author, subreddit, url, link, score, comments, createdAt, nsfw }`; Get Post gives `post` and `comments`. Removed and deleted posts and NSFW posts are left out.
* **Only Posts From The Last (minutes)** leaves out older posts, so a schedule that runs every N minutes with the same N sees each post once.
* **Credential** "Reddit App": the customer's own app from reddit.com/prefs/apps ("script"), written `client_id:client_secret:reddit_username`. Each run gets an app-only token (client credentials, read-only, one hour) and sends the User-Agent Reddit asks for, `web:rxj-workflows:1.0 (by /u/<username>)`. Subreddit names and post ids are checked before they go into an address.
* Errors: a refused app (client id or secret), Reddit's rate limit (about 100 requests a minute per app), a private or banned subreddit.
* Using Reddit's API for a business may need Reddit's agreement; the credential's help and the guide say so. The node never posts: people reply themselves.

**Hunter.io** (`https://api.hunter.io/v2`, the key in the `X-API-KEY` header, never in an address)

| Operation | What it gives |
| --------- | ------------- |
| Domain Search | A company's published emails from its Domain (a domain, a website address or an email address) or Company name, optionally only Personal or Generic ones and a Department, up to Limit (10, at most 100): `{{json hunter.emails}}` (`email`, `type`, `confidence`, names, `position`, `department`, `linkedin`, `verified`), `organization`, `pattern`, `total` |
| Email Finder | A person's email from First and Last Name (or Full Name) and the Domain or Company: `email`, `found`, `score`, `position`, `verified` |
| Email Verifier | `status` (valid, invalid, accept_all, webmail, disposable, unknown), `result`, `score`, `deliverable` (true only for valid), `disposable`, `webmail` |
| Account | Searches and verifications used and available, and the reset date |

* Every lookup uses the customer's Hunter credits. Errors name a refused key, used-up credits, and a person who asked Hunter to remove them (451).
* As AI Agent tools both nodes are "read": they look things up and change nothing.
* Not built: posting or replying on Reddit, a Reddit trigger (a Schedule Trigger with Only Posts From The Last does the same), Hunter's bulk endpoints and lead lists, ZeroBounce and Pipedrive.

## Shopify and WooCommerce

Two store nodes and two triggers. The nodes can also be AI Agent tools: reading is "read", creating and updating is "write" (so it asks for approval by default).

| Node | Operations |
| ---- | ---------- |
| Shopify | Get, list and update orders; get, list, create and update products; get, search, create and update customers; get, set and adjust an inventory level; list locations; list abandoned checkouts |
| WooCommerce | Get, list and update orders; add an order note; get, list, create and update products (with stock quantity); get, list, create and update customers |

* **Shopify** uses the Admin REST API with a custom app's access token. The node's **Shop Domain** must be the store's `myshopify.com` address: the token is sent nowhere else. Shopify calls the REST API "legacy" and is moving to GraphQL, but still serves it; the node asks for version `2025-01`, Shopify answers a retired version with its oldest supported one, and **API Version** can be set on the node.
* **WooCommerce** uses REST API v3 with a consumer key and secret, sent as HTTP Basic authentication. **Store URL** must be `https`. The key is never put in the address. Some hosts remove the `Authorization` header before WordPress sees it, and the store then answers 401 "cannot list resources" with a correct key; that has to be fixed on the host.
* **Lists** come back as `{{json <name>.items}}` and `{{<name>.count}}`, at most 100 (default 20). Put a **Split Out** node with Input List `<name>` after one to run the next nodes once per item. **Fields** limits what each item contains; an answer over 3 MB is refused with that advice.
* **Additional Fields** takes a JSON object in the store's own field names, merged into what is sent, for anything the node has no field for.
* A redirect from the store is not followed, because the request carries the key. The error names where the store pointed, so the address can be corrected.
* **Inventory** in Shopify belongs to an *inventory item* at a *location*: take `variants.0.inventory_item_id` from Get Product and a location from List Locations.
* **List Abandoned Checkouts** returns checkouts that were started, not completed, and last touched between "at least" and "at most" minutes ago. By default those without an email address and phone number are left out.

### Store triggers

| Trigger | Set up in the store | Signature |
| ------- | ------------------- | --------- |
| Shopify Trigger | Settings > Notifications > Webhooks: one webhook per event, format JSON, the node's Webhook URL | `X-Shopify-Hmac-Sha256`, checked with the signing secret shown on that page (or the app's API secret key for a webhook an app created) |
| WooCommerce Trigger | WooCommerce > Settings > Advanced > Webhooks: status Active, a topic, the node's Webhook URL as Delivery URL, and a Secret | `X-WC-Webhook-Signature`, checked with the same Secret typed into the node |

* Each trigger node listens for one **Event** (or any). A correctly signed delivery of another event is answered `200` and starts nothing, because both stores switch a webhook off when it keeps failing.
* **Shopify events:** order created, paid, updated, fulfilled, cancelled; product created, updated; customer created; checkout created, updated.
* **WooCommerce events:** order created, updated; product created, updated; customer created; and **Order paid**, which WooCommerce has no topic for. Give the WooCommerce webhook the topic *Order updated*: the run starts once per order, the first time the order has a payment date.
* **Only When The Order Status Is** (WooCommerce) starts a run only for orders in that status, once per order and status. WooCommerce often sends "Order updated" several times for one change.
* **Activate the workflow before saving the webhook in WooCommerce.** WooCommerce checks the address when the webhook is saved and reports an error for a workflow that is not active.
* The run starts with `{{shopify.event}}`, `{{shopify.id}}`, `{{shopify.email}}`, `{{shopify.phone}}`, `{{shopify.customerName}}` and the store's whole payload at `{{shopify.order}}` (or `.product`, `.customer`, `.checkout`); the same names under `{{woocommerce...}}`. `phone` and `email` are taken from wherever the payload has them (an order has a phone number in up to five places).
* Signed events are not refused for being old, unlike Stripe and Typeform: Shopify retries a failed delivery for hours, so an age limit would drop real orders after an outage. A repeat is stopped by the duplicate check for 7 days; a signed request that someone captured could start a run again after that.

---

# 💬 Messaging Integrations

| Integration | Description         |
| ----------- | ------------------- |
| Discord     | Discord automation. Only the kinds of mention typed in the message itself (@everyone or @here, <@user>, <@&role>) notify anyone; a mention inside a {{value}} is posted as text |
| Slack       | Slack notifications through an incoming webhook (hooks.slack.com/services/..., sent as text) or a Workflow Builder webhook (hooks.slack.com/triggers/..., sent as the variable content). In an incoming webhook, <!channel>, <@user> or a link inside a {{value}} is shown as text; the ones typed in the message work |
| Telegram    | Bot messaging: text, or a file with a caption, and the Telegram Trigger for incoming messages |
| WhatsApp    | Text, template, file, reply-button and list-menu messages via the WhatsApp Business Cloud API, and the WhatsApp Trigger. See "WhatsApp buttons and list menus" |
| Messenger   | Text and picture replies to people who wrote to your Facebook Page, answers to comments on its posts (public reply, private reply, hide), and the Messenger Trigger |
| Instagram   | Text and picture direct messages, answers to comments on posts and reels (public reply, private reply, hide), the Instagram Trigger, and photo posts, Reels, carousels and Stories (with the Instagram / Facebook Post node) |
| Twilio      | SMS and WhatsApp messages |
| LinkedIn    | Posts on your profile or a Company Page: text, a link card or a picture. See "LinkedIn" |
| YouTube     | Upload videos, change their details and thumbnail, list the channel's videos, read and reply to comments. See "YouTube" |
| Email       | SMTP email, with file attachments |
| Gmail       | Email through a connected Google account, with file attachments |
| Resend      | Email through the Resend API, with file attachments |
| SendGrid    | Email through the SendGrid API, with file attachments |

## Messenger and Instagram

Three nodes and two triggers on Meta's Graph API. As AI Agent tools all three nodes are "write", so they ask for approval by default.

| Node | What it does |
| ---- | ------------ |
| Messenger | Sends a text or a picture to someone who wrote to your Facebook Page; replies to, privately answers or hides a comment on its posts |
| Instagram | Sends a text or a picture as a direct message from your Instagram professional account; replies to, privately answers or hides a comment on its posts and reels |
| Instagram / Facebook Post | Publishes on the Instagram account (a photo, a Reel, a carousel of 2 to 10 pictures and videos, a Story) or on the Facebook Page (a photo or a video) |
| Messenger Trigger, Instagram Trigger | Start a run for each incoming message, comment, or both (**Trigger On**), with `chatInput` and `sessionId` for an AI Agent |

* **Who can be written to.** A Page or an Instagram account can only message people who wrote to it first, and by their id from the trigger (`{{messenger.from}}`, `{{instagram.from}}`), not by name or phone number. A plain reply arrives within 24 hours of the person's last message. **Message Type** offers Meta's tags for later messages (human agent, post-purchase update and so on); they are not for promotion.
* **Two ways an Instagram account is connected**, chosen on the node as **Account Connected**: through a Facebook Page (a *Facebook Page* credential, calls go to `graph.facebook.com`) or with Instagram Login (an *Instagram* credential, calls go to `graph.instagram.com`). Messenger and Facebook Page posts always use the Facebook Page credential.
* **The token** is sent in an `Authorization` header to those two hosts only, never in an address.
* **Pictures.** Meta does not take an upload for these calls: it downloads the picture from a web address. The **Image** field takes a public `https` address, or a file variable. A file is handed over as its signed download link (valid 15 minutes), so the app has to run on a public `https` address for that. An address on a private network is refused.
* **Instagram posts** take JPEG only, between 4:5 and 1.91:1 in shape, with a caption of up to 2200 characters. The node makes a container, waits until Instagram has prepared it (up to 20 seconds) and publishes it. With a Facebook Page credential and no Instagram Account ID, the Instagram account connected to the Page is looked up.
* **Reels, carousels, Stories and Facebook videos.** Meta fetches the media from an address, like the pictures: a public `https` address, or a file variable (handed over as its 15-minute signed link, so the app has to be on a public `https` address; workflow files are at most 10 MB, so larger videos need a public address). A web address is a video when it ends in `.mp4`, `.mov` or `.m4v`; a file by its type (`video/mp4`, `video/quicktime`). Pictures in carousels and Stories are JPEG, like feed photos.
  * **Instagram Reel:** a container with `media_type: REELS`, the video, the caption, **Also Show In The Feed** (`share_to_feed`, on by default) and an optional **Cover Image URL**.
  * **Instagram Carousel:** **Pictures and Videos**, 2 to 10, one per line in the order shown. One container per item (`is_carousel_item`, videos as `VIDEO`), then the carousel container with the items' ids and the caption.
  * **Instagram Story:** one picture or video (`media_type: STORIES`), no caption.
  * **Facebook Page Video:** `POST /{page}/videos` with the address, the caption as description and an optional Title. Facebook answers at once and processes the video afterwards (`processing: true` in the result); it shows on the Page when that is done.
  * **Waiting for Instagram.** A video takes Instagram a while to prepare, so the run checks the container's `status_code` in steps of their own, 10 seconds apart, at most 30 times (5 minutes), sleeping in between (`step.sleep`: nothing runs and no request is held open). A carousel's videos are waited for before the carousel is made, and the carousel itself before it is published. `ERROR` or `EXPIRED` fails the node with Instagram's reason and the video rules. As an AI Agent tool there are no steps to sleep in, so it waits in place for a minute at most.
  * Every call that creates something is its own step, so a retry never publishes twice. The result is `{ platform, type, id, accountId, url }` (`type`: reel, carousel or story).
  * Not built: Facebook Reels (their upload API is separate), scheduled posts, product tags and collaborators.
* **A post is public as soon as the node has run** and is not taken back when a later node fails.
* **Triggers** use the same two checks as the WhatsApp Trigger: Meta's verify token when the webhook is saved, and the `X-Hub-Signature-256` signature (made with the app secret) on every event. Echoes of the account's own messages, deleted messages, read and delivery receipts and reactions start nothing. Button taps and quick replies do, with their payload at `{{messenger.payload}}`. Attachments are given as a list of `{ type, url }`; they are not downloaded.
* **Comments (comment to DM).** A trigger's **Trigger On** is **Messages** (the default, and what every trigger saved before this means), **Comments on posts**, or **Messages and comments**. Comments come from Meta's `feed` change on a Page (subscribe the Page's webhook to **feed**; it needs `pages_read_engagement` and `pages_manage_metadata`) and the `comments` change on Instagram (needs `instagram_manage_comments`, or `instagram_business_manage_comments` with Instagram Login).
  * **Which comments:** only new ones (`verb: add`; edits, removals, likes and new posts start nothing) and never the account's own, so the workflow's public reply does not start it again. **Only Comments Containing** takes comma-separated keywords matched as whole words in any case (`price` matches "PRICE?" but not "priceless", Urdu and Arabic words too); **Only On These Posts** takes post or media ids (on Facebook the whole `<page>_<post>` id or the part after the underscore). Both are empty by default: every comment. A delivery starts a run when any of the workflow's trigger nodes of that channel accepts it, at most once per comment (`comment:<id>` duplicate check).
  * **The run gets** `{{instagram.type}}` = `comment`, `.commentId`, `.postId`, `.text` (also `{{chatInput}}`), `.from`, `.fromName` (Facebook name or Instagram user name), `.accountId`, `.parentId` (a reply to another comment), `.mediaType` (Instagram: FEED, REELS...), `.timestamp`; the same under `{{messenger...}}` for a Page.
  * **Answering:** the Messenger and Instagram nodes have **Reply to Comment** (a public reply: `POST /{comment}/comments` on Facebook, `/{comment}/replies` on Instagram; 8000 and 2200 characters), **Send Private Reply** (one message to the commenter, addressed by `recipient.comment_id`, so it needs no earlier conversation; Meta allows one per comment, within 7 days of it, and the ordinary 24-hour window starts when the person answers) and **Hide Comment** (`is_hidden` / `hide`). Each takes **Comment ID** `{{instagram.commentId}}`. Results: `{ commentId, replyId }`, `{ commentId, messageId, recipientId }` and `{ commentId, hidden: true }`. As AI Agent tools all three are "write".
  * A test run from the editor of a trigger set to Comments starts with a sample comment that contains its first keyword.
  * Not built: a trigger for mentions and story replies, editing or deleting comments, and live-video comments.
* **One address per Meta app.** Meta sends all of an app's Page (or Instagram) events to one Callback URL, so one app feeds one workflow per channel.
* Receiving messages from people who are not testers of the app needs Meta's app review (`pages_messaging`, `instagram_manage_messages` or `instagram_business_manage_messages`); posting needs `pages_manage_posts` or `instagram_content_publish` / `instagram_business_content_publish`.

---

# 🔐 Credentials & Security

All credentials are encrypted before database storage using AES encryption.

Supported credential types:

| Type          | Used By       |
| ------------- | ------------- |
| OPENAI        | OpenAI nodes, Vector Store embeddings |
| ANTHROPIC     | Claude nodes  |
| GEMINI        | Gemini nodes, Vector Store embeddings |
| DEEPSEEK      | DeepSeek node |
| KIMI          | Kimi node     |
| QWEN          | Qwen node     |
| OPENAI_COMPATIBLE | Chat Model node (the API key of whichever provider preset is picked: OpenRouter, Groq, Zhipu, MiniMax, Ollama...) |
| SMTP          | Email node    |
| GOOGLE_OAUTH2 | Gmail, Gmail Trigger, Google Drive, Google Sheets, Google Calendar, Google Search Console ("Sign in with Google") |
| GOOGLE_SHEETS | Google Sheets (service account) |
| GOOGLE_CALENDAR | Google Calendar (service account) |
| NOTION        | Notion nodes  |
| TELEGRAM      | Telegram node and Telegram Trigger |
| WHATSAPP      | WhatsApp node (Cloud API access token) |
| FACEBOOK_PAGE | Messenger node, Facebook Page posts, and Instagram through a Page (Page access token) |
| INSTAGRAM     | Instagram node and posts for an account that uses Instagram Login (Instagram access token) |
| TWILIO        | Twilio node (`AccountSID:AuthToken`) |
| RESEND        | Resend node (API key) |
| SENDGRID      | SendGrid node (API key) |
| TAVILY        | Web Search node with Tavily (API key) |
| BRAVE_SEARCH  | Web Search node with Brave Search (subscription token) |
| JINA_READER   | Read Web Page node with Jina Reader, and the Vector Store's Jina reranker (API key) |
| COHERE        | The Vector Store's Cohere reranker (API key) |
| FIRECRAWL     | Read Web Page node with Firecrawl (API key) |
| GITHUB        | GitHub node (personal access token) |
| AIRTABLE      | Airtable node (personal access token) |
| JIRA          | Jira node (`email:api-token`) |
| HUBSPOT       | HubSpot node (private app access token) |
| SALESFORCE    | Salesforce node ("Connect Salesforce", production or sandbox) |
| SHOPIFY       | Shopify node (a custom app's Admin API access token, `shpat_...`) |
| WOOCOMMERCE   | WooCommerce node (`consumer_key:consumer_secret`) |
| WORDPRESS     | WordPress node (`username:application password`) |
| CREATOMATE    | Render Video node with Creatomate (API key) |
| JSON2VIDEO    | Render Video node with JSON2Video (API key) |
| REDDIT        | Reddit node (`client_id:client_secret:reddit_username` of the customer's Reddit app) |
| HUNTER        | Hunter.io node (API key) |
| YOUTUBE       | YouTube node ("Connect YouTube": a Google refresh token with the two YouTube scopes, and the channel's id and title) |
| S3            | S3 Storage node (provider, endpoint, region, access key ID and secret access key) |
| LINKEDIN      | LinkedIn node ("Connect LinkedIn": the access token, its expiry and the member's id; renewed with Reconnect) |
| GOOGLE_SEARCH_CONSOLE | Google Search Console node (service account: project id, client email, private key). A Google account (GOOGLE_OAUTH2) works too |
| POSTGRES      | Postgres node (connection string) |
| MYSQL         | MySQL node (`mysql://user:password@host:3306/database`) |
| SSH           | SSH node (host, port, username, and a private key or password; optional host key fingerprint) |
| HTTP_HEADER_AUTH / HTTP_BEARER_AUTH / HTTP_BASIC_AUTH | HTTP Request and MCP Client nodes |
| HTTP_QUERY_AUTH | HTTP Request and MCP Client nodes: an API key sent as a URL parameter, written `name: value` (for example `api_key: your-key`). Added to the address only when the request is sent, and redacted from stored node data and errors like every credential value |

## Security

* **Outbound requests:** URLs, database hosts and SSH hosts typed in by users cannot point at private or local addresses (SSRF guard, including redirects and DNS tricks). A self-hosted server that needs to reach something on its own network, for example Ollama, lists exactly that in `PRIVATE_NETWORK_ALLOWLIST`:

  ```
  PRIVATE_NETWORK_ALLOWLIST=127.0.0.1:11434,10.0.0.0/24,db.internal:5432
  ```

  | Entry | Allows |
  | ----- | ------ |
  | `127.0.0.1:11434` | that address on that port only |
  | `10.0.0.5` | that address on any port |
  | `10.0.0.0/24` | every address of the range, on any port |
  | `ollama.lan:11434`, `db.internal` | that host name (with or without a port), whatever private address it resolves to |
  | `[::1]:11434`, `fd00:1234::/64` | the same for IPv6; an address with a port goes in brackets |

  * Everything private that is not listed stays refused, cloud metadata (`169.254.169.254`) included.
  * A request has to match by what it uses: `http://localhost:11434` is allowed by `localhost:11434`, not by `127.0.0.1:11434`, because `localhost` can also resolve to `::1` and every address of a name has to be allowed. Use the same form in the node as in the list. The Chat Model node's default Ollama address is `http://localhost:11434/v1`, so for that the entry is `localhost:11434`.
  * A range with a port (`10.0.0.0/24:5432`) is not supported. Entries that cannot be read are ignored and named in a warning at startup.
  * `ALLOW_PRIVATE_NETWORK_REQUESTS=true` still works and opens **every** private address; the allowlist then has no effect. It logs a warning at startup recommending the allowlist, which is the safer choice.
* **Webhooks:** per-node secrets or provider signatures (Stripe, WhatsApp, Messenger, Instagram, Typeform, Telegram, Shopify, WooCommerce), a bearer token for the MCP Server Trigger, and a per-workflow rate limit.
  * Every secret, token and signature is compared in constant time (`secretsMatch` in `src/lib/webhook-security.ts`, built on `crypto.timingSafeEqual`).
  * **Stripe and Typeform events older than 5 minutes are refused**, so a captured request cannot be sent again later. Stripe signs its own timestamp. Typeform's signature has none, so the submission's `submitted_at` (which is inside the signed body) is used. A Typeform delivery that is retried more than 5 minutes after the form was submitted, for example after the app was down, is therefore refused and shows as failed in Typeform.
  * **Telegram:** activating a workflow registers the bot's webhook with a `secret_token`, and every update has to carry it in `X-Telegram-Bot-Api-Secret-Token`. The token is derived from `ENCRYPTION_KEY`; without that key no webhook is registered and no update is accepted.
  * **Polar:** both places Polar can post to verify its signature with `POLAR_WEBHOOK_SECRET`: the Better Auth plugin's `/api/auth/polar/webhooks` and `/api/webhooks/polar`. Without the secret the second answers 503 and changes nothing.
* **Inngest:** in production (`NODE_ENV=production`) the server refuses to start without `INNGEST_SIGNING_KEY`, the key that proves a call to `/api/inngest` comes from Inngest. `next build` is not affected.
* **Security headers** on every response (`src/config/security-headers.ts`, wired in `next.config.ts`):

  | Header | Value | Where |
  | ------ | ----- | ----- |
  | `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | everywhere, in production only |
  | `X-Frame-Options` | `DENY` | everywhere except the hosted chat page `/chat/<id>` |
  | `X-Content-Type-Options` | `nosniff` | everywhere |
  | `Permissions-Policy` | camera, microphone, geolocation, payment, USB and the motion sensors switched off | everywhere |
  | `Referrer-Policy` | `strict-origin-when-cross-origin` | pages (API routes that need one set their own) |
  | `Content-Security-Policy-Report-Only` | the policy described below | pages |

  * **The Content-Security-Policy is report-only.** Browsers report what it would block and block nothing. Reports go to the app's Sentry project, or to `CSP_REPORT_URI` if that is set. It allows the app's own origin, inline scripts and styles (Next.js and the UI libraries need them), images from any https address, connections to any https or wss address, and Cloudflare's Turnstile, plus Google Tag Manager's scripts (and its preview mode's styles and fonts) on every page except `/chat` (see "Analytics"); it refuses plugins, foreign `<base>` and form targets, and being framed. The plan is to tighten it from the reports and then enforce it.
  * **Only the website chat widget can be embedded.** No page can be shown in a frame on another site, with one exception: the hosted chat page `/chat/<id>`, which the widget frames. `/chat` is the only entry of `EMBEDDABLE_PATH_PREFIXES` in `src/config/security-headers.ts`; only those paths lose `X-Frame-Options` and `frame-ancestors 'none'`. The chat page then sends its own enforcing `Content-Security-Policy: frame-ancestors ...` for each widget: the widget's allowed domains, any site when the list is empty, and `'none'` when there is no such public chat. The widget's API (`/api/chat/...`), its script and every other page stay `DENY`.
  * `preload` is not in the HSTS header: it is hard to undo. Add it there once every subdomain is https for good.
* **Search engines:** `/robots.txt` and `/sitemap.xml` offer only the public pages (landing, Pricing, Docs, About, Contact, Sign up, Log in, Terms, Privacy) and keep the app (including `/upgrade`), the API and customers' public forms and chats out (`src/features/marketing/lib/seo-routes.ts`). Each page has its own change frequency; Terms, Privacy and Contact also carry `lastModified`, the date in `LEGAL.updated` (`legal-content.ts`), and the other pages none, because a date that is not true makes search engines ignore it. A self-hosted server offers nothing. Sentry's example pages, which anyone could have used to send errors to the Sentry project, are removed.
* **Duplicate deliveries:** an event a provider sends twice starts one run, not two (see below).
* **Webhook responses** are served with a sandbox policy so a workflow cannot run scripts on the app's origin.
* **Sign-in:** email verification for password sign-ups, password reset by email, Google and GitHub sign-in.
* **Sandboxed code:** the Code node and `{{ $json }}` expressions run in QuickJS with no access to Node, the network or the filesystem. Every run gets an engine of its own with these limits; going over one fails that node with a message that says which:
  * **Memory:** 64 MB. Each Code node run has a WebAssembly memory of its own that cannot grow past that, and gives all of it back when the run ends; expressions share one such engine. (QuickJS's built-in limit alone only refuses a single allocation over the limit, not many small ones.)
  * **Call depth:** a 128 KB stack, about 700 nested calls, so endless recursion ends as a "stack overflow" error.
  * **Time:** a Code node is stopped after its **Timeout (seconds)** setting, 10 by default and 60 at most; one expression after 1 second.
  * **Result size:** the JSON a Code node returns, and the result of one expression, may be 1 MB at most (`SANDBOX_MAX_OUTPUT_KB`). A Code node keeps at most 200 `console.log` lines of 10,000 characters each.
  * The engine runs on the server's main thread, so a script that uses its whole timeout holds up other requests on that server for that long. Keep the timeout low unless a script really needs it.
* **Credentials** are encrypted with AES-256-GCM and never sent to the browser; the key can be changed without losing them (see "Credential encryption and key rotation").
* **Files:** download links are signed and expire after 15 minutes; files are always sent as attachments with `nosniff`; XLSX, DOCX, PDF and CSV files are checked against size, page, time and row limits before or while they are read (see "Files").
* **Tenant isolation:** every workflow, execution, credential and file belongs to one workspace (kept under its owner's account, see Teams and roles), and every API key to one account. Anything that loads one of them by id goes through a single check, `assertOwnership` in `src/lib/ownership.ts`: a record that belongs to someone else gets the same `404` "not found" as one that does not exist, in the app, in `/api/v1` and on file download links. `scripts/test-tenant-isolation.ts` tries every such route as a second user (see `docs/TESTING.md`, T11d).
* **Execution logs:** credential values and common secret shapes are replaced with `[REDACTED]` before node input, output and errors are stored or sent to Sentry; execution data is deleted after 7, 30 or 90 days; a workflow can be set not to save node data at all (see "Execution logs: redaction and retention").
* **SQL injection:** in the Postgres and MySQL nodes, values belong in **Query Parameters** (a JSON array, one value per `$1` or `?`), which accepts expressions such as `["{{webhook.body.email}}"]` and never mixes them into the SQL. An "Execute Query" whose query text contains a `{{ }}` expression shows a warning in the editor and is refused when the workflow runs, unless the node's **Allow expressions in query text (unsafe)** option is on (off by default). Nodes that already had expressions in their query before this rule keep working: the migration switches the option on for them.
* **SSH:** the server address is part of the credential, so a saved key can only be used against that server. Private and local addresses are refused, a command has a time limit (30 seconds, up to 120) and an output limit, and the node only runs on a self-hosted or managed server, not on the hosted app. Use `{{shellQuote value}}` for anything that comes from outside the workflow, such as webhook data, so it cannot be read as extra commands.

---

## Execution logs: redaction and retention

**Redaction.** A run always works with the real data. What is *stored* about it is redacted first, with `[REDACTED]` in place of each secret:

| Stored | What is redacted |
| ------ | ---------------- |
| Each node's input, output, error and stack trace; the execution's error | The values of all your credentials (also inside a longer text, such as a URL or an error message), and the well-known shapes below |
| The execution's final output | Credential values only. This is also what a webhook that answers "when the last node finishes", the chat panel and `GET /api/v1/executions/:id` return, so a token a workflow made on purpose is not changed |
| The data the run started with (kept for Retry) | Nothing: a retry has to start from the same data |

The well-known shapes: `sk-...` keys, `AKIA...` AWS key ids, Slack `xoxb-`/`xoxp-`/`xoxa-` tokens, GitHub `ghp_...` tokens, JSON Web Tokens, `Bearer ...` tokens, the values of `Authorization`, `Proxy-Authorization`, `Cookie`, `Set-Cookie` and `X-API-Key` headers, and the password in connection strings like `postgresql://user:password@host`. Credential values shorter than 6 characters are not matched, and for credentials with several fields (SMTP, SSH, Google, Salesforce) the host, username and similar fields are left readable.

The same redaction of well-known shapes runs on everything sent to Sentry (errors, traces and logs).

**Retention.** On the **Executions** page, **Execution data retention** sets how long your execution data is kept: 7, 30 (default) or 90 days. A nightly job deletes older executions with their node data. An execution from the current month keeps its row (status, times and error message) until the month ends, because the monthly execution limit counts it; everything else about it is deleted. Running executions are not touched.

**Don't save node input/output.** In the editor, the gear button next to the Active switch has this workflow setting (off by default). When it is on, runs of that workflow store only their status, times and errors (redacted as above). Such runs cannot be retried, the execution page shows no data for them, and a webhook that answers "when the last node finishes" returns an empty object; use a Respond to Webhook node instead.

## Credential encryption and key rotation

Everything a credential holds (an API key, a login, or the OAuth tokens of a connected Google or Salesforce account) is stored encrypted in `Credential.value`. It is decrypted only on the server, at the moment a node needs it. The browser never receives it, encrypted or not: the Credentials pages get the name, type and dates, and the edit form only says that a secret is saved. Leaving the secret empty when editing keeps the saved one.

**Format**

```
v1:<base64 of  IV (12 bytes) | auth tag (16 bytes) | ciphertext>
```

* Cipher: AES-256-GCM. The IV is random for every value, and the auth tag makes a changed or damaged value fail to decrypt instead of giving a wrong secret.
* Key: 256 bits, derived from `ENCRYPTION_KEY` with scrypt. Use a long random value, for example `openssl rand -base64 32`.
* `v1:` is the format version, so the format can change later without guessing.
* Values saved before this format (written by the `cryptr` package: hex text, no prefix, AES-256-GCM with a 16-byte IV) are still read. The rotation script rewrites them as `v1:`; run it once after upgrading, without changing any key, to convert them.

**Changing the key**

1. Back up the database.
2. Set `ENCRYPTION_KEY_PREVIOUS` to the current key and `ENCRYPTION_KEY` to the new one, and deploy or restart. From now on new values are written with the new key, and old values are still read with the previous one, so nothing stops working.
3. See what the script would do: `npx tsx scripts/rotate-encryption-key.ts --dry-run`
4. Run it: `npx tsx scripts/rotate-encryption-key.ts` (or `npm run rotate-encryption-key`). It goes through the credentials 100 at a time and re-encrypts each with the new key. Values that are already current are skipped, so it can be stopped and run again. A credential a user saves while it runs is not overwritten.
5. When it ends with "Every credential is encrypted with the current key", activate every workflow that has a **Telegram Trigger** once more (switch it off and on). Telegram's webhook secret is derived from the key; the old one is only accepted while `ENCRYPTION_KEY_PREVIOUS` is set.
6. Remove `ENCRYPTION_KEY_PREVIOUS` and deploy or restart.

If the script lists credentials that "could not be read", they were written with a key that is neither of the two: check `ENCRYPTION_KEY_PREVIOUS`, and keep it set until the list is empty. The script prints credential ids only, never values, and exits with code 1 in that case.

The script must run with the same `ENCRYPTION_KEY`, `ENCRYPTION_KEY_PREVIOUS` and `DATABASE_URL` as the app. It reads `.env` when there is one.

---

# 🔌 Public API

Create a key under **Settings → API Keys** (account menu at the bottom of the sidebar; every account) and send it as `Authorization: Bearer <key>` or `X-API-Key: <key>`.

| Endpoint | Scope | Description |
| -------- | ----- | ----------- |
| `GET /api/v1/workflows` | `workflows:read` | List your workflows |
| `POST /api/v1/workflows/:id/execute` | `workflows:execute` | Run a workflow from its manual trigger; the JSON body becomes the run's variables |
| `GET /api/v1/executions/:id` | `executions:read` | Status and, once finished, the output |
| `GET /api/v1/executions?workflowId=...` | `executions:read` | Recent executions |
| `POST /api/v1/executions/:id/retry` | `executions:retry` | Run an execution again with the same starting data |

**API keys**

* The full key is shown once, when it is created. Only its SHA-256 hash and a short prefix (`rxj_ab12cd…`) are stored, so a key cannot be read back from the app or the database.
* Each key has **scopes** and an optional **expiry date** (the key works until the end of that day, UTC). A request to a route whose scope the key lacks gets `403` with the name of the missing scope; an expired, revoked or unknown key gets `401`.
* Each key may make `API_RATE_LIMIT_PER_MINUTE` requests per minute (default 120); after that it gets `429` with a `Retry-After` header.
* The **API Keys** page lists every key with its prefix, scopes, created, last used and expiry, and a **Revoke** button that stops the key at once.
* Keys created before scopes existed keep every scope and have no expiry.

```bash
curl -X POST "$APP_URL/api/v1/workflows/<workflowId>/execute" \
  -H "Authorization: Bearer <your-api-key>" \
  -H "Content-Type: application/json" \
  -d '{"customer":"Ali"}'
```

---

# 💳 SaaS Billing & Subscription System

RXJ includes a complete SaaS monetization architecture powered by Polar.

## SaaS Features

* Dynamic plan detection and runtime casting via Prisma Enums
* Usage-based monetization
* Workflow usage tracking
* Execution usage tracking
* Credential usage limits
* No free account: a 7-day trial, then the account upgrades or is locked. See "7-day trial, then upgrade" below
* No plans: every account has every node and feature (SSH only on self-hosted and managed servers). See "No plans: one set of limits" below
* Billing management page
* Polar customer portal integration
* Better Auth Polar webhook sub-plugin lifecycle syncing architecture
* Dynamic sidebar plan UI with live checkout state cache invalidation

## 7-day trial, then upgrade

There is no free account on the hosted app (`src/lib/subscription/access.ts`):

* **A new account** gets a 7-day trial when it is made (`trialEndsAt`, set in `src/lib/auth.ts`). During it, every node and 10 built-in templates (`TRIAL_TEMPLATE_IDS`; a template an admin adds is a trial template when saved with the FREE plan). The others show **Upgrade** in the gallery, and "Use template" refuses them on the server too.
* **After the trial** the account is locked until it upgrades: every page of the app sends it to **/upgrade** (outside the app's layout, with Billing, Contact and Sign out), every workspace tRPC call answers FORBIDDEN, the public API answers **402**, and its workflows stop: webhooks, forms with a trigger, schedules and the Gmail and RSS polls skip them (they are left out of the query, so no run and no Inngest event), and the engine refuses any other run ("the account's 7-day free trial has ended"), inside the step it already had. The workflows, credentials and history are kept.
* **Upgrading** is buying the managed private server (`MANAGED_SERVER_CHECKOUT_PATH`, the email of the account filled in). A live managed server subscription (`active`, `trialing`, `past_due`) unlocks the account; it is linked to the account by its verified email the first time the account opens a page after paying. Also unlocked: accounts with an older paid plan (any plan but FREE), admins (`ADMIN_EMAILS`), and every self-hosted server (no trial there).
* **The sidebar** has an **Upgrade** button above the account menu while the account is on its trial, with the days left.
* **Existing accounts** got 7 days from the moment the `existing_accounts_trial` migration ran (free accounts without a trial date or with one in the past). An account without a trial date is treated as having 7 days from when it was made.
* **The wording** in the landing page FAQ, the Docs page and the Platform guide describes the trial, with the number of days from `TRIAL_DAYS`.
* Not covered: a teammate in someone else's workspace is locked by their own account's trial, not by the workspace owner's.

## No plans: one set of limits

There are no Beginner, Intermediate or Pro plans (`src/config/plans.ts`). Every account can use every node and feature, with the same limits, which protect the hosted app's costs:

| What | Every account on the hosted app | A self-hosted or managed server |
| ---- | ------------------------------- | ------------------------------- |
| Workflows and credentials | No limit | No limit |
| Workflow runs | 2,000 a month (`HOSTED_MONTHLY_EXECUTIONS`) | No limit |
| Messages | The daily caps under "Limits against abuse" | No limit |
| RXJ AI (included) | Bought credits only | Its owner's own keys |
| SSH | Not available: anyone who signs up could use the server's address against other people's servers | Yes |

* The `plan` column stays in the database for older rows; every plan name now means the same limits. `trialEndsAt` is the trial's end (see above). The functions that callers use (`getRequiredPlanForNode`, `canUseTemplate`, `PLAN_LIMITS[...]`) keep their names.
* What only an own server offers says so in plain words ("SSH is only available on a self-hosted or managed RXJ server (see Pricing)"), and the dialog it opens shows the server's message and links to the managed private server. A role error (a viewer who may not edit) is shown as the error it is.
* **Earlier subscribers** of the old plans are not charged anything new, but Polar keeps billing their subscriptions until they are cancelled: cancel or refund them in Polar.

## Support messages

Customers reach the platform's owner in two ways:

* **Email:** **Sidebar → Support** shows the support address (`SUPPORT_EMAIL`, or the Contact page's address in `LEGAL`) with "Write an email" and a copy button. Those emails are answered from the owner's own inbox.
* **A message from RXJ:** **Send a message** on the Support page, or **Help** in the workflow editor's top bar. The popup asks for a title (up to 120 characters), a message (up to 5,000), and a name and email to reply to (filled in from the account). From the editor, the workflow and the node selected on the canvas go with it, and the popup says so. Only a workflow of the workspace the customer is in is attached; credentials are never sent. At most 5 messages an hour per account.
* Each message is saved (`support_message`) and emailed to the support address (to the first admin when there is none), with Reply-To set to the customer, so replying to that email answers them. The customer sees their messages and the replies under **Support → My messages**.
* **Support** is in its own **Help** group of the sidebar panel.

### Admin area (`/admin`)

Only for admins: a verified address in `ADMIN_EMAILS`. For anyone else the pages answer "not found" and the sidebar has no **Admin** item; every procedure checks again on the server. Answering and changing a status also need two-factor on the admin's account. The plan for the rest is in `docs/ADMIN_DASHBOARD_PLAN.md`.

* **Overview:** new and open support messages (highlighted when there are new ones), accounts, sign-ups this week, active workflows, runs this month, failed runs in the last 24 hours.
* **Support:** the messages, newest first, filtered by New / In progress / Resolved. `?message=<id>` (the link in the owner's email) opens one. A message shows the sender, their account if its address differs, the page, and a read-only view of the workflow: its nodes' names and types, which nodes use a credential, and its last failed run's failing node and error. Never node settings or credential values.
* **Customers** (`/admin/customers`): every account with its workflows, active workflows, runs this month, failed runs this month, sign-up date and last sign-in, busiest first (most runs this month), with badges for open support messages and managed servers. Search by name or email; at most the 500 newest matching accounts. Clicking one opens its workflows (name, node count, on or off), its 10 latest failed runs (workflow, failing node, error), its managed servers and its support messages. Never node settings, credentials or run data.
* **Managed servers** (`/admin/servers`): moved here from Settings.
* **Errors** (`/admin/errors`): failed workflow runs of the last 24 hours, 7 days or 30 days (the newest 1,000). **By customer**: each customer with how many runs failed, in how many workflows, and when last; open one for their failed runs (workflow, failing node, error). **By error**: the same node type and error across customers, e.g. "Gmail · invalid_grant · 14 runs · 6 customers". What differs from run to run (ids, numbers, quoted values, URLs) is left out so one problem is one group (`src/lib/admin-errors.ts`). Clicking a run shows every node it ran in order, with status, time and error, never their input or output. The Overview's "Failed runs" tile links here. Crashes of the app itself are in Sentry.
* **Email** (`/admin/email`): write a subject and a message and send it to every account in one click (or only accounts with a verified email). Each account gets its own copy ("Hi <first name>," … "The RXJ team"), so no one sees another address. Plain text, line breaks kept. **Send me a test** sends one copy to the admin; **Send to N accounts** asks once, then sends through Resend's batch API, 100 emails a call, 0.6 s apart (`src/lib/admin-broadcast.ts`). Each batch carries an idempotency key, so a retried request emails no one twice. Needs `RESEND_API_KEY` (and `EMAIL_FROM` for a real sender address) and two-factor on the admin's account; at most 5,000 accounts at once, because the send runs inside one request. The result says how many were sent and why any were not; a real send is in the audit log. Resend's own plan limits apply (the free plan sends 100 emails a day). There is no unsubscribe link: use it for announcements about the service, not marketing.
* **Reply:** saved as a `support_reply`, shown under the customer's **Support → My messages** ("RXJ support"), and emailed to the address they gave. A new message becomes "In progress", or "Resolved" with **Mark as resolved**. Replies and status changes are in the audit log.
* A self-hosted server shows no support address unless its owner sets `SUPPORT_EMAIL`; its messages go to that server's own admins.

## What is on sale: the managed private server

The pricing page and the landing page show one offer: the **managed private server**, $20 a month (`src/config/pricing-plans.ts`). RXJ is installed on the client's own server (see "Self-hosting") and looked after for them, and the $20 covers building and looking after up to 5 of their workflows (the server itself has no limit; more workflows are priced separately). The Beginner, Intermediate and Pro plans are no longer sold.

* **Buying:** the button goes to `/managed-server/checkout`, which opens the Polar checkout link in `NEXT_PUBLIC_MANAGED_SERVER_CHECKOUT_URL` with the signed-in buyer's RXJ email filled in (Polar's `customer_email`), so they pay with the address their server is linked by. Signed out, the link opens as it is; the pricing page asks buyers to sign in first. The link is the sandbox one while testing and the production one when live. Without it the button says "Coming soon". The link can also be sent to a client directly.
* **After paying:** set the link's success URL in Polar to `<app URL>/managed-server/thanks?checkout_id={CHECKOUT_ID}`. That page sends the buyer to **Settings → Private server**, where they install the server themselves with one command (below).
* **Webhooks:** only the three plan products change a user's plan (`getPlanForPolarProduct` in `src/config/plans.ts`). A subscription of the product in `POLAR_MANAGED_SERVER_PRODUCT_ID` keeps one `ManagedServer` row per subscription (its status follows every `subscription.*` event, and the same event twice changes nothing). Both Polar webhook addresses do this. It never changes the buyer's plan.

### Self-serve install of a managed server

Nobody has to log in to a customer's server to set it up:

1. The customer signs in with the address they paid with. The server row is given to the account once that address is **verified**, because anyone can sign up with someone else's address.
2. In **Settings → Private server** they enter their domain and admin email and press **Make install command**. The command is shown once. It carries an install token (`rxjms_...`) of which only the SHA-256 hash is stored. A new command replaces the old token.
3. On their VPS they paste: `curl -fsSL <app URL>/install.sh | sudo bash -s -- --platform <app URL> --token rxjms_... --domain ... --email ...`

`public/install.sh` checks the token with RXJ first (and that the subscription is paid), installs Docker and git, downloads RXJ to `/opt/rxj`, writes `self-host/.env` with new secrets, warns when the domain's DNS does not point at the server, starts it, and adds three systemd timers that run `self-host/rxj-agent.sh`:

| Timer | When | What |
| ----- | ---- | ---- |
| `rxj-heartbeat` | every 15 minutes | `POST /api/managed-servers/heartbeat`: domain, version (commit + image), container states, disk use, last backup. Never workflows, credentials or data |
| `rxj-backup` | nightly, around 03:00 | `pg_dump` to `/opt/rxj/self-host/backups`, kept 14 days, plus a copy of `.env` |
| `rxj-update` | weekly, Sunday 04:00 to 07:00 (spread out) | `git pull`, `docker compose pull`, `up -d` (the app migrates its own database when it starts) |

* The token lives in `self-host/.env.agent` (mode 600), not in `.env`, so the app never sees it. The agent reads that file line by line; it does not run it.
* **Pause updates on every server** (a bad release): set `MANAGED_SERVER_UPDATES_PAUSED=true` on the hosted app. One server: `RXJ_AUTO_UPDATE=false` in its `.env.agent`.
* The heartbeat endpoint answers 404 on a self-hosted server, refuses unknown tokens (401) and malformed reports (400), and is rate limited per server (20 a minute).
* **Popup after paying:** the thanks page Polar opens after payment shows a popup with the five steps to connect the server (sign in with the email you paid with, rent a server, point the domain, make the install command, paste it on the server), ending with "You can see these steps again any time in Settings → Private server, or on the Docs page in the sidebar." The same popup opens once inside the app for a paid server that is not installed yet (also for a buyer who made their account after paying); closing it, or opening Settings → Private server, is remembered per server (`managedServerWelcome` in the user's `onboarding` JSON, no new column). The steps are one list: `src/features/managed-servers/lib/install-steps.ts`.
* **Settings → Private server** shows the customer their server: waiting for install, online, not reporting (no heartbeat for 35 minutes) or subscription ended, with its last report, last backup and version.
* **Paid with another address:** the purchase is not linked to any account (the fleet page says "No account yet"). An admin with two-factor on presses **Assign** on the fleet page and types the email of the customer's RXJ account; the account must exist. **Reassign** moves a server to another account. Both are in the audit log, the admin's and the account's. The customer's empty Private server page tells them to contact you.
* **Admin → Managed servers** (`/admin/servers`, admins only; the old Settings address redirects there) lists every customer's server, problems first: not reporting, a container that is down, no backup for 48 hours.
* The installer also works without a token, for anyone self-hosting: `curl -fsSL <app URL>/install.sh | sudo bash -s -- --domain rxj.example.com --email you@example.com`. Then it sends nothing anywhere.
* Not done yet: backups go to the server's own disk only (not off-site; the plan is in [`docs/OFFSITE_BACKUPS_PLAN.md`](docs/OFFSITE_BACKUPS_PLAN.md)), and nobody is emailed when a server stops reporting. The fleet page shows both.
* **Earlier plan subscribers** keep the Polar customer portal under Billing, where they can cancel; their plan column no longer changes anything. Prompts about what only an own server offers open the pricing page.

---

# 📊 Usage Tracking System

RXJ tracks:

* workflow usage
* monthly executions
* credential limits

Users can view:

* workflows used
* executions used

**How the numbers are counted** (`src/lib/subscription/usage-counts.ts`). Usage belongs to the workspace, so it is the workspace owner's.

* **Workflows** are counted from the workflow rows: the same rows the Workflows list shows. Creating a workflow, using a template, Build with AI, creating a chatbot and a Git pull all check the plan's limit against that count, and the sidebar shows it. Nothing is stored, so a workflow deleted in the app or straight in the database is gone from the number at once.
* **Executions this month** (UTC) are counted by the engine, once per run, whatever started it: manual runs, webhooks and other triggers, schedules, the API, the chat widget, retries, evaluation rows and sub-workflows. The count is in the `execution_usage` table and **only goes up**: deleting executions or workflows does not give any back. A run that would go over the limit is refused and not counted. Before the first run of a month the month's existing executions are the count, so the switch to this counter gave none back.
* The old `user.workflowCount` and `user.executionsUsed` columns are no longer read or written. They are dropped in a later change.
* `scripts/reconcile-usage.ts` recomputes the numbers from the rows: `npx tsx scripts/reconcile-usage.ts --dry-run` prints what it would change, without the flag it changes it. It never lowers an execution count.

**Deleting a workflow** removes, besides the workflow (whose nodes, connections, executions, versions, pinned data and evaluation datasets go with it by `ON DELETE CASCADE`), its agent memory, and the webhook of an active Telegram Trigger. For workflows that were deleted straight in the database, `scripts/cleanup-orphans.ts` finds what was left behind (agent memory, chat widget messages, chatbot documents, duplicate-delivery keys) and Telegram bots whose webhook points at a workflow that no longer exists: `npx tsx --conditions=react-server scripts/cleanup-orphans.ts --dry-run` reports, without the flag it deletes and removes the webhooks. AI usage rows are kept on purpose: the month's AI spend stays complete.

**Page speed.** A request reads its session once (`src/lib/request-session.ts`, shared by the dashboard layout, the page and its tRPC prefetches), and a tRPC batch reads the session and looks up the workspace once for all its procedures. `PERF_LOG=1` logs, with `[perf]` in front, how long each tRPC procedure, session read and database query takes; it is off unless set.

## AI token usage and cost

Every call to a language or embedding model is written down with the tokens the provider reported: input, output and cached input. This covers the AI Agent, the model nodes (OpenAI, Anthropic, Gemini, Chat Model, DeepSeek, Kimi, Qwen), the Text Classifier, the Information Extractor, the Vector Store's embeddings and chat-model reranking, and the Document Loader's embeddings, also when one of them runs as an AI Agent tool. Only counts are stored, never prompts or answers, and they are kept after an execution's data is deleted so the month stays complete.

* **Price table.** An admin with two-factor on sets what each model costs under **Settings → AI model prices**: provider, model, and US dollars per million input, output and cached input tokens. Provider and model are matched exactly, ignoring case. The provider is `openai`, `anthropic`, `gemini`, the Chat Model preset (`openrouter`, `deepseek`, `kimi`...) or `custom`. The table starts empty; the card lists the models that ran without a price so they can be added with one click. Price changes are in the audit log.
* **Cost** is worked out when the call is made, from the price at that moment. Changing a price later does not change calls already recorded. A model without a price shows as "No price": it is not counted as free and not counted as money.
* **Execution view.** An execution's page has an **AI usage** table: one line per node and model with calls, tokens and cost, and the total of the run. An AI Agent's calls are one line per model that answered.
* **Billing page.** **AI spend this month** shows the total since the 1st (UTC), the tokens, and the spend per workflow.
* **Budgets (optional).** A monthly AI budget can be set for the workspace (Settings → AI budgets, also on the Billing page) and for a workflow (editor → settings icon → **Monthly AI budget**). When the month's spend reaches a budget, the next node that calls a model stops the run with "Monthly AI budget reached..." until the budget is raised, removed, or the month ends. The check runs before each AI node, so the month can end slightly over the budget, by what the last node cost.

The amounts are estimates for keeping an eye on spend. You pay your providers directly and their invoice is what counts: tokens written to a provider's cache are priced as normal input, and a model without a price does not count towards a budget.

## Built-in AI credits: RXJ AI (included)

A user can run cheap models without an API key of their own. The platform's provider keys do the calling and the user pays with **AI credits**.

* **Credits.** One credit is a tenth of a US cent of model cost: 1,000 credits are one dollar. A call's cost comes from the price table above ("AI token usage and cost"), at the price set when the call is made.
* **No free credits.** New and existing accounts get no monthly credits: RXJ AI (included) only runs on credits bought under **Billing**. The number is `MONTHLY_AI_CREDITS` in `src/config/ai-credits.ts` (0). Set above 0, every account would get that many a month (calendar month, UTC, not carried over), paid by the platform's keys, and Billing and Usage would show them again.
* **Setting it up (admins).** Under **Settings → RXJ AI (included)** an admin with two-factor on adds a provider (one of the Chat Model presets that has its own address, for example Zhipu GLM or DeepSeek), its API key and the model IDs users may pick. The key is stored encrypted, is never shown again, and is covered by the key rotation script. A provider can be switched off without removing it. **Every included model needs a row in the price table**: without one it cannot be used, because it would cost no credits; the card says which models are missing a price. Saving and removing a provider is in the audit log. Until a provider is added, users do not see any of this.
* **Using it.** On a **Chat Model** node the credential list has **RXJ AI (included)**. With it, Provider and Model have to be one of the included ones (the dialog says which, and "Load models" lists them). It works wherever a Chat Model node works: as a step, as the model of an AI Agent, Text Classifier, Information Extractor, Analyze Image / Document or Guardrails, as a fallback model and behind a Model Router. **Build with AI** offers it in its credential list too. The platform's key is only ever sent to the provider's own address, never to a Base URL typed into the node.
* **What is charged.** Each included call is written down like any other (the execution's AI usage table, the Billing page) and its cost is taken from the month's plan credits first, then from bought credits.
* **Hard stop.** With no bought credits left, a node that uses RXJ AI (included) fails before it calls anything, with: "You have no RXJ AI (included) credits: it runs on credits you buy. Buy credits at `<app>/billing`, or pick your own API key credential on the node." Build with AI shows the same message. The check is made before a node runs, not during it, so the last node (an agent with many steps, for example) can use more than was left; bought credits never go below zero.
* **Billing page.** The **AI credits** card shows what is left of the month's credits and of bought credits, and has the buttons to buy more.
* **Buying credits (Polar credit packs).** A pack is a one-time product in Polar. `POLAR_CREDIT_PACKS` lists the packs on sale as `<product id>:<credits>`, comma-separated, for example `prod_abc:5000,prod_def:25000`; the price is whatever the product costs in Polar. "Buy 5,000 credits" opens Polar's checkout. When Polar reports the order as paid (`order.paid` on the Polar webhook), the credits are added. Each order is counted once, however often Polar sends the event. Bought credits do not expire and are used after the month's plan credits. Without `POLAR_CREDIT_PACKS` there are no buy buttons, only the link to the plans.
* **AI budgets** still apply: an included call has a cost, so it counts towards the account's and the workflow's monthly AI budget and appears in "AI spend this month" (where the note about paying your provider does not apply to it).

---

# 🏠 Landing page and brand

The page at `/` is the public marketing page. It is built once and rebuilt at most every hour, and it does not load the workflow editor.

* **Where it is.** The route is `src/app/page.tsx`; the sections, the navbar and the hero's workflow canvas are in `src/features/marketing/components/`, and the words (features, use cases, security, FAQ) in `src/features/marketing/lib/content.ts`. A claim there is changed together with the feature it describes.
* **What comes from the code, not from the page.** The number of nodes is counted from the schema's `NodeType`. The plans and prices are `src/config/pricing-plans.ts`, which the Pricing page uses too. The limits and AI credits in the FAQ come from `src/config/plans.ts` and `src/config/ai-credits.ts`.
* **Templates.** Up to six **published** templates of the gallery, most used first, English ones before the others. Hidden templates are never read. A use case links to a template when a published English one matches its name. Without templates (or without a database at build time) the section shows a link to the gallery instead.
* **Integrations strip.** `src/features/marketing/lib/integrations.ts`, with glyphs from the `simple-icons` package. Add an integration only when its node exists.
* **Colours and fonts.** `src/app/marketing.css`: the colours are sampled from the logo (violet `#9829FD`, indigo `#401EFB`, blue `#1568FD`, sky `#0099FE`, ink `#03031A`), scoped to `.mkt`, and follow the system light/dark preference. The navbar, hero, security band, final call to action and footer are always dark, because the logo is drawn for a dark background. Headings are Bricolage Grotesque, body text Geist. The app itself keeps its own theme.
* **Motion** is CSS only (no animation library) and is switched off for `prefers-reduced-motion`; the hero canvas then shows the finished run.
* **Logo.** The source is `public/logos/RXJ.png` and is never edited. `node scripts/generate-brand-assets.mjs` makes the cropped wordmark with a transparent background (`public/brand/rxj-wordmark.png`), and, on the dark background, `src/app/favicon.ico`, `src/app/icon.png` and `src/app/apple-icon.png` from it; run it again when the logo changes. `RxjLogo` (`src/features/marketing/components/rxj-logo.tsx`) shows it: plain on a dark surface, with `tile` on a light one (the sign-in pages).
* **"Featured on" row.** The footer links to the directories in `src/features/marketing/lib/featured-on.ts`, which ask for a link back before they list a site for free. Removing one can take the RXJ listing there down. Not shown on a self-hosted server.
* **Sharing image.** `src/app/opengraph-image.tsx` draws the 1200 × 630 image with the logo and the headline; `twitter-image.tsx` uses the same one. Their addresses and the canonical URL are built from `NEXT_PUBLIC_APP_URL`.
* **Docs and About.** `/docs` is a getting-started guide and `/about` says what RXJ is; both are static pages inside `MarketingShell` (`src/features/marketing/components/marketing-shell.tsx`: the navbar, a dark header, the footer). Their words are in `src/features/marketing/lib/docs-content.ts` and `about-content.ts`, and follow the same rule as `content.ts`. The navbar links to Docs.
* **Footer.** `src/features/marketing/components/site-footer.tsx`, shared by every public page: Product, Resources (with Docs), Company (About, Contact, Terms, Privacy) and Account. It links only to pages that exist. A "Cookie settings" button next to the copyright reopens the analytics banner (only when analytics is on).
* **Terms, Privacy and Contact.** `/terms`, `/privacy` and `/contact` (`src/features/marketing/components/legal-page.tsx`). The operator, contact address, governing law and "last updated" date are one constant, `LEGAL` in `src/features/marketing/lib/legal-content.ts`, with the words of both policies. These are the URLs to give **Meta app review** (Privacy policy URL: `/privacy`; Data deletion instructions URL: `/privacy#data-deletion`; Terms of Service URL: `/terms`) and **Google OAuth verification** (the privacy policy contains Google's Limited Use statement). The sign-up form links to both. A self-hosted server redirects all three to `/workflows`, because they describe the hosted service. Change the date in `LEGAL` whenever the words change.
* **Not there yet:** social links.

## Analytics (Google Tag Manager / GA4)

The hosted app loads Google Analytics 4 through Google Tag Manager, with `@next/third-parties/google` (`GoogleTagManager`). It is off unless `NEXT_PUBLIC_GTM_ID` is set when the app is built.

* **One switch.** `src/config/analytics.ts` exports `analyticsId` and `isAnalyticsEnabled`. The id must look like `GTM-XXXX` (a container) or `G-XXXX` (a bare GA4 measurement id, loaded as gtag.js). Unset or empty: nothing loads, no script, no `dataLayer`, no banner. Invalid: the same, and the server logs a warning when it starts.
* **Never on the self-hosted edition.** With `NEXT_PUBLIC_SELF_HOSTED=true` it is off even if the id is set, so managed private servers (the same image) never load it either. The Dockerfile and `self-host/` files do not mention the variable.
* **Where it loads.** One client component in the root layout (`src/features/analytics/components/analytics.tsx`) decides by path with `shouldLoadAnalytics`: the marketing pages (`/`, `/pricing`, `/docs`, `/about`, `/contact`, `/terms`, `/privacy`), sign-up and sign-in, and the signed-in app (workflows, editor, executions, settings, billing, `/upgrade`, `/managed-server/*`).
* **Where it never loads:** `ANALYTICS_BLOCKED_PATHS`: customers' public chat pages (`/chat/*`) and forms (`/forms/*`, including the wait-for-form pages with a token), everything under `/api/*` (approval pages, webhooks and their sandboxed responses, files, Better Auth's verify and reset links), `/widget.js`, `/monitoring`, and the pages whose URL carries a secret: `/reset-password?token=...`, `/two-factor` and `/verify-email`. Once loaded, the tag stays for the rest of a visit (a script cannot be unloaded), but a blocked page reached by client navigation gets no page view and no banner.
* **No personal data.** Nothing about the account (email, name, user, workspace or workflow ids or names) is pushed into the `dataLayer`. Page titles are fixed words, never a workflow's name.
* **Query strings are stripped (the chosen approach: a cleaned `page_location` pushed by the app).** Before the tag script, the app pushes `{ page_location, page_referrer }` into the `dataLayer`, so the values are there when the container's Initialization trigger fires; then on every page, including client navigations, it pushes `{ event: "rxj_page_view", page_location, page_referrer, page_path }` with `page_location` and `page_referrer` cut to origin + path by `cleanPageUrl`: the query string (which can hold `checkout_id`, `signature`, `expires`, `token`) and the fragment go, ids in the path stay, and only `utm_*` campaign tags are kept. It also runs `gtag("set", { page_location, page_referrer })`. The GTM container must send page views from this event, not on its own (see "Setting up the GTM container" below). With a bare `G-` id the app sends the same `page_view` itself, with `send_page_view: false` on the config.
* **Consent (Consent Mode v2).** Before the tag script is added, the app runs `gtag("consent", "default", { ad_storage, ad_user_data, ad_personalization, analytics_storage: "denied", wait_for_update: 500 })`, then the stored choice if there is one. The banner (`cookie-banner.tsx`) offers "Accept analytics" and "Decline" with a link to `/privacy#analytics`; the choice runs `gtag("consent", "update", ...)` with `analytics_storage` granted or denied (ad storage always denied) and is kept in `localStorage` (`rxj.analytics-consent`). Declining also removes the `_ga` cookies. "Cookie settings" in the footer and under Settings → Profile reopens it. The banner uses the marketing styles on the marketing pages and the app theme elsewhere, animates only without `prefers-reduced-motion`, and sits above the minimap in the workflow editor, clear of the zoom controls.
* **Custom events** (sign up, purchase, workflow created) are not sent yet. `pushEvent` in `src/features/analytics/lib/gtag.ts` is the place for them, without account details. No Google Ads or remarketing.
* **Setting up the GTM container:**
  1. A **Google tag** with the GA4 measurement id (`G-...`), trigger **Initialization - All Pages**. Configuration settings: `send_page_view` = `false`, `page_location` = a Data Layer Variable `page_location`, `page_referrer` = a Data Layer Variable `page_referrer`.
  2. A **GA4 Event** tag, event name `page_view`, the same measurement id, event parameters `page_location` and `page_referrer` from the same two variables, trigger **Custom Event** `rxj_page_view`.
  3. In GA4 (Admin → Data streams → Enhanced measurement): under Page views → advanced settings, switch off **Page changes based on browser history events** (the app sends those page views itself), and switch off **Site search** (it reads search terms from the query string). The other enhanced measurement events take `page_location` from the Google tag, so they get the cleaned address too.
  4. Consent: both tags have Google's built-in consent checks (the GA4 tags need `analytics_storage`); add no extra consent requirement. Then **Submit / Publish** the container.

---

# 🎯 Onboarding System

RXJ includes onboarding UX to improve activation and retention.

## Current Features

* First-time onboarding page
* Create workflow CTA
* Workflow templates, with 53 built-in starter templates in English (see below)
* Build with AI: a workflow from a description (see below)
* One-click chatbot: documents or website pages in, a website widget, share link and WhatsApp out (see below)
* Guided product introduction

## Workflow templates

The **Templates** page is a gallery of ready-made workflows. "Use template" copies one into the user's account as a new workflow, which opens with its nodes marked "Not Configured" wherever the user has to connect their own account.

* **Built-in templates** are added by database migrations and can be edited or hidden by an admin like any other: *Invoice to Google Sheets*, *CV screening: score and email*, *Shopify order paid: WhatsApp confirmation* and *Shopify abandoned cart: email reminder*. The WhatsApp one sends an approved message template, because WhatsApp does not let a business start a conversation with free text; its description says how to set that up and how to switch it to WooCommerce. The abandoned cart one runs every hour and emails the shoppers whose checkout was last touched one to two hours ago.
* **Publishing:** an admin builds a workflow, then picks it under **New template** and gives it a name, description and category. Editing a template can replace its content with the current version of a workflow; hidden templates are visible to admins only.
* **Admins** are accounts whose email is in the `ADMIN_EMAILS` environment variable **and** is verified. Only they can publish, edit and delete templates. A Google or GitHub sign-in counts as verified; a password account has to confirm its email first, which needs `RESEND_API_KEY`. Without that key the server logs a warning at startup, and a password account using an admin address stays an ordinary user.
* **Admins need two-factor authentication.** Publishing, editing and deleting templates is refused until the admin turns it on under **Settings**; until then the Templates page shows a note with a link there instead of the admin buttons.
* **What a template never contains:** stored credentials, webhook and signing secrets, WhatsApp verify tokens and app secrets, Slack and Discord webhook URLs, and the workflow an Execute Workflow node pointed at. Anything typed into ordinary fields (a key pasted into a header, a prompt) is copied as it is.
* **Secret scan:** before a template is published or updated, every field of every node is scanned for the secret shapes the log redaction knows (`sk-` keys, Bearer tokens, JWTs, AWS, Slack and GitHub tokens, passwords in URLs) and for hand-typed values in `Authorization`, `Cookie` and `X-API-Key` headers. Values made only of `{{ }}` expressions pass. If anything is found the template is not saved and the dialog lists the node and field (never the value). An admin can tick **I checked this, publish anyway** to save it regardless. Editing only a template's details scans its stored content again. The scan knows those shapes only, so a secret of another shape still has to be caught by reading the workflow.
* **The gallery.** Compact cards of the same height: an **Own server** badge with a lock on a template that has an SSH node (on the hosted app), language, name, category, a two-line summary, up to four node chips then "+N", and **Use template** (**Own server** on a locked one, which explains the managed server). Clicking a card opens a **Details** panel with the whole description, the setup steps as a numbered list, every node used, and the same button. Filters: search, category and language; sort by most used or newest. 24 cards at first, then **Load more**. The grid has 4 columns on wide screens, 3 next to the sidebar at 1366 px and 1 on a phone; it follows the width the page gets, so collapsing the sidebar can add a column. The page does not poll and its links do not prefetch.
* **Summary and steps** come from the one description field: the summary is the text before "Set up:" (or "To set it up:", "سیٹ اپ:", "الإعداد:"), and the steps are what follows, one per line, numbered, or one per sentence or semicolon. A description without that marker is all summary. There is no separate database field.
* **No plans:** every template is open to every account (`canUseTemplate` in `src/features/templates/lib/template-data.ts`), except one with a node only a self-hosted server runs (SSH, on the hosted app). **Use template** checks that on the server, from the nodes that will be copied. The plan an admin once stored on a template row no longer counts.
* Workflows already made from a template do not change when the template is edited or deleted.
* **Language.** Templates are English only. The `language` column stays (always `en`), but the gallery has no language filter or badge and the template form no language field. The Urdu and Arabic versions the starters used to have were removed by the `english_only_templates` migration (it deletes only the app's own `tpl_starter_*_ur` / `_ar` rows; workflows made from them are copies and stay).
* **Starter templates** ship with the app as JSON seed data in `src/features/templates/seed/`, in English: 53 templates. They are built in: the `starter_templates_built_in` migration put the first 52 in the gallery and each later one has a migration of its own (`instagram_comment_to_dm_template`), published and open to every account, and there is no admin step. Afterwards an admin can edit, hide or delete each one like any template; running the migration again changes nothing (a template already there, also one edited since, is left alone). A new seed reaches the gallery only through a new migration: print its INSERT statements with `npx tsx scripts/print-builtin-template-sql.ts starters`, keep only the new ones, and put them in a migration (see CLAUDE.md). A changed seed does not change the template already in the gallery.

  | Starter template | What it does | Who |
  | ---------------- | ------------ | ---- |
  | WhatsApp clinic appointment bot | Answers patients about doctors, hours and fees and books appointments into a Google Sheet. Gives no medical advice | Everyone |
  | School fee reminder on WhatsApp | On the 1st of the month reads the fee list from a Google Sheet and sends an approved WhatsApp template to parents who have not paid | Everyone |
  | WhatsApp shop order bot | Shows the menu, takes the order, adds up the total and saves it in a Google Sheet | Everyone |
  | WhatsApp real estate lead bot | Asks what the person wants (buy, rent or sell, type, area, budget, timeline) and saves the lead in a Google Sheet | Everyone |
  | Support FAQ bot | A website chat that answers from a list of questions and answers written into the agent's instructions | Everyone |
  | Cash-on-delivery order confirmation on WhatsApp | Each new cash-on-delivery order gets a WhatsApp message asking the customer to confirm. | Everyone |
  | Order status on WhatsApp | Customers send their order number on WhatsApp and get the status back in their own language. | Everyone |
  | WhatsApp helper that understands voice notes | Answers customers' WhatsApp questions about your business, including voice notes in Urdu, Arabic or English, which are turned into text first. | Everyone |
  | WhatsApp product catalogue assistant | Answers product questions on WhatsApp from your own catalogue files and hands the chat to your team on Telegram when a customer wants to order or needs a person. | Everyone |
  | Appointment reminders on WhatsApp | Every evening at 18:00 (Pakistan time), reads your bookings sheet and sends a WhatsApp reminder to everyone booked for tomorrow. | Everyone |
  | After-sale review request on WhatsApp | Three days after a Shopify order is fulfilled, asks the customer on WhatsApp to rate it from 1 to 5. | Everyone |
  | Expense logger on Telegram | Send your bot a message like "fuel 2500" or "bought stock for 12000" and it adds a dated row to a Google Sheet with the item, amount and category. | Everyone |
  | Overdue invoice reminder on Telegram | Every morning at 09:00 (Pakistan time), sends you one Telegram message for each unpaid invoice in your sheet that is past its due date. | Everyone |
  | Contact form to Google Sheets with confirmation email | A hosted contact form: every submission becomes a row in your Google Sheet and the person gets a confirmation email from your Gmail. | Everyone |
  | Marketplace order emails to Google Sheets | Reads the new-order emails your marketplace or website sends you (Daraz, Noon, Amazon or your own shop) and writes each order as a row: number, customer, items, total and city. | Everyone |
  | AI email replies you approve first | For each new customer email, Gemini drafts a reply from your business facts; you approve or reject it in RXJ (Approvals), and only approved replies are sent, in the same thread. | Everyone |
  | Daily Shopify sales email | Every morning at 08:00 (Pakistan time), emails you yesterday's paid Shopify orders: how many, the total and the list. | Everyone |
  | Weekly PDF report from a Google Sheet | Every Monday at 09:00 (Pakistan time), reads a Google Sheet (sales, expenses or donations), totals the amount per category and emails you a PDF report. | Everyone |
  | School admission enquiries | Parents fill in an admission form; the enquiry is saved to a Google Sheet and the parent gets an email straight away with the fee for that class and the next step. | Everyone |
  | Shopify paid orders ledger in Google Sheets | Every paid Shopify order becomes a row in a Google Sheet for your accounts: date, order, customer, phone, total, currency and payment method. | Everyone |
  | Website chat that answers order questions | A chat for your WooCommerce website: it looks up a visitor's orders by the email they ordered with and tells them the status, and answers delivery and return questions. | Everyone |
  | Website chat that answers from your documents | A chat widget for your website that answers only from your own documents: brochures, price lists, FAQs and policies in a Google Drive folder. | Everyone |
  | Staff check-in on Telegram | Staff send "in" or "out" (or a short note) to your Telegram bot and it is logged with the time and their name in a Google Sheet, so you have a simple attendance record. | Everyone |
  | New Shopify order alert on Telegram | Every new Shopify order posts a short summary to your team's Telegram group: order number, customer, phone, city and total, so packing can start at once. | Everyone |
  | Simple AI bot on Telegram | A Telegram bot that answers any question with Gemini, in the language it is asked in. | Everyone |
  | Staff knowledge bot on Telegram | Your staff ask the Telegram bot questions (prices, procedures, policies) and get answers from the documents in a Google Drive folder. | Everyone |
  | Customer feedback form with unhappy-customer alert | A feedback form for your shop, clinic or restaurant. | Everyone |
  | Facebook Page FAQ bot on Messenger | Answers the common questions people send to your Facebook Page (hours, delivery, payment) on Messenger, in their language, from facts you write. | Everyone |
  | Telegram voice notes to Notion | Send a voice note to your Telegram bot (in Urdu, Arabic or English) and it is written out as text and saved as a page in a Notion database: ideas, to-dos and meeting notes on the go. | Everyone |
  | School announcements with principal approval | Teachers submit an announcement on a form; the principal approves or rejects it on Telegram, and approved announcements are posted to the parents' Telegram channel. | Everyone |
  | Leave and expense requests with Telegram approval | Staff request leave or an expense on a form; the manager approves or rejects it with one tap on Telegram, and the person gets the answer by email. | Everyone |
  | Booking form to Google Calendar | Customers pick a date and a time slot on a booking form; a 30-minute event goes into your Google Calendar and they get a confirmation email. | Everyone |
  | Event registration with a PDF ticket | People register for your event, class or seminar on a form and get their own PDF ticket by email at once. | Everyone |
  | Quote requests drafted by AI, sent after your approval | Customers ask for a price on a form; Gemini drafts a quote from your price list, you check it in RXJ (Approvals), and only approved quotes are emailed to the customer. | Everyone |
  | Low stock alert on Telegram | When a Shopify product is updated and one of its variants has fewer than 5 in stock, you get a Telegram message with the product, variant and quantity, so you can reorder in time. | Everyone |
  | Shipping email with tracking link | When a Shopify order is fulfilled, the customer gets an email in your own words with the courier and the tracking link. | Everyone |
  | Product descriptions written by AI | When you add a product to Shopify, Gemini writes a short English description from its title, type and tags and saves it on the product. | Everyone |
  | Cancelled order alert from WooCommerce | When an order in your WooCommerce store is cancelled, your team gets a Telegram message with the order, customer, phone and total, so someone can call and save the sale or stop the parcel. | Everyone |
  | PDF summary by email | Upload a PDF (a contract, a report, a tender, a circular) on a form and get a short summary with the key points by email a minute later. | Everyone |
  | Invoice generator: PDF by email and to Google Drive | Fill in a short form and get a numbered PDF invoice: it is emailed to your customer and a copy is saved to a Google Drive folder. | Everyone |
  | WhatsApp AI customer support with hand-off | Answers customers on WhatsApp from your FAQ, prices and hours, with a memory per phone number. When someone asks for a person, or the answer is not in your facts, it emails you a summary instead of guessing. | Everyone |
  | Website lead form with AI summary, alert and reply | A hosted enquiry form: Gemini sorts and summarises each enquiry, it becomes a Google Sheets row, you get an email alert at once and the person gets a short personal reply. | Everyone |
  | AI email triage with replies you approve | Sorts new email into urgent, sales, support, invoice or spam: urgent mail pings you on Telegram, replies for urgent, sales and support are drafted and only sent after your approval, invoices are copied to your accountant, spam is marked as read. | Everyone |
  | WhatsApp lead qualifier to Google Sheets | Asks people who message you on WhatsApp for their name, need, budget and timeline, one question at a time, and saves each lead as a sheet row; emails you when someone wants a person. | Everyone |
  | Telegram AI assistant with memory | A Telegram bot that answers from your business facts and remembers each chat, so follow-up questions make sense. | Everyone |
  | Support tickets sorted by AI and sent to the right team | A support form: Gemini sets the category and priority, the ticket is logged in Google Sheets, the customer gets an acknowledgement, and billing and technical tickets go to their Slack channels, delivery to your dispatch email, the rest to you. | Everyone |
  | Booking form to Google Calendar with a reminder the day before | Like the booking form above, plus a reminder email 24 hours before the appointment (for bookings up to 8 days ahead, the Wait node's limit). | Everyone |
  | Social media posts drafted by AI, saved for review | Type a topic and Gemini drafts a LinkedIn post, an Instagram caption and a post for X, saved as one Airtable record with the status Draft. Nothing is published. | Everyone |
  | Daily business digest with an AI summary | Every morning, yesterday's Shopify orders counted by code (total, paid, pending, cancelled, not yet shipped, biggest orders) with a short Gemini summary of what needs attention, by email. | Everyone |
  | Shopify order shipped: WhatsApp tracking update | When an order is fulfilled with a tracking link, the customer gets an approved WhatsApp template with the order, courier and link. | Everyone |
  | Unpaid WooCommerce order reminder on WhatsApp | Once a day, each order still waiting for payment one to two days after it was placed gets one WhatsApp reminder with its payment link. | Everyone |
  | Meeting recording to summary and action items | Upload a recording on a form and get the summary, decisions and action items by email, with the transcript attached (files up to 10 MB). | Everyone |
  | Instagram comment to DM: leads in Google Sheets | When someone comments a keyword such as PRICE under a post or reel: a private reply with your details, a public reply, and a row in Google Sheets with the user name, comment and post (see "Messenger and Instagram") | Everyone |

  Every starter is open to every account. The agent's instructions and example details (clinic, menu, FAQ) are written in the template's language and are meant to be replaced. A seed file holds the workflow once and its texts per language; a setting written `@text:<key>` takes that text. To add a template or a translation, edit the JSON: the tests check that every language has every text.

  More about the seeds:
  * **Open to everyone.** No starter has an SSH node, so all 53 run on every account. The seeds still carry the plan they were written for; it no longer counts, and the tests check that every starter is open.
  * **Description.** Each one is a summary for the card, then `Set up:` and the steps separated by semicolons; the details panel shows them as a numbered list. At most 600 characters.
  * **Forms.** A form field's name (`{{form.<name>}}`) is made from the Latin letters of its label. The tests check that every `{{form.x}}` a template reads is one of its fields.
  * **Times.** Schedules run in UTC. A starter that runs at a local time is written for Pakistan: 18:00 is `0 13 * * *`. Booking times carry the offset (`+05:00`).
  * **Google Sheets.** Every Sheets node in a starter says its operation (`append`, Append Row); the `sheets_template_operation` migration wrote it into the rows already in the gallery.
  * **Left for the user.** Settings only the user can give (Phone Number ID, Chat ID, a Drive file or folder, Store URL, Shop Domain) are saved empty, and the workflow opens with those nodes marked Not Configured.
  * **Check against the editor.** `npx tsx scripts/check-starter-templates.ts` runs every starter in every language through the same check "Build with AI" uses before a workflow goes into the editor (node types, operations, required settings, ports and connections) against the real node registry, builds the editor's nodes and edges, and checks the declared plan. No database or network.

## Build with AI

Describe a workflow in words and get it on the canvas. The **Build with AI** button is on the Workflows page (makes a new workflow) and at the top right of the editor (builds on an empty canvas, or changes the workflow that is there).

* **Whose model.** It calls a chat model with one of the user's own stored credentials, picked in the dialog: OpenAI, Anthropic, Gemini, DeepSeek, Kimi, Qwen, or any provider of the Chat Model node (OpenAI-compatible, with its provider preset and base URL). The Model field is optional where the provider has a default. The choice is remembered in the browser. There is no platform key for it. Its calls are on the AI usage page as their own line, "Build with AI", they count towards the account's monthly AI spend, and a used-up account AI budget stops the builder too.
* **The catalogue.** The model gets a machine-readable list of every node type: type, description, fields (name, kind, options, required, default), input and output ports, the credential it needs and what its result looks like. The list is made in the browser from the node registry (`src/config/node-components.ts`), the node selector's descriptions and each node's settings, so a new node made with `createIntegrationNode` is in it without further work. Nodes with a hand-written dialog are described in `src/features/ai-builder/lib/manual-specs.ts`; a test fails when a registered node is described nowhere.
* **The check.** The model has to answer with JSON (`name`, `summary`, `nodes`, `connections`). The server checks it: known node types, the fields' kinds and options, required fields, that every connection uses ports the nodes really have (including Switch rules and Text Classifier categories), that a model, memory or parser node is on the port made for it, a trigger, one variable name per node, nothing unconnected, and no cycles. When something is wrong the answer goes back to the model **once**, with the list of problems; if the second answer fails too, the dialog shows the problems and nothing is changed.
* **Loops.** The engine only runs forward: a Loop node repeats what is on its "Each item" output by itself. A connection from the end of the loop back to the Loop node (how n8n draws it) is dropped; any other cycle is refused.
* **Credentials are never filled in.** Stored credentials, webhook secrets, Slack and Discord webhook URLs and the like are not sent to the model and cannot be set by it. New nodes open as **Not Configured** and the dialog lists what is still to set up. Which node types exist and which the user's plan includes is decided on the server; plan-locked nodes are left out of the catalogue.
* **Never active.** A workflow made from the Workflows page is saved inactive. In the editor nothing is saved at all: the result is put on the canvas, and the user reviews it and clicks **Save**. Activating is always the user's step.
* **Follow-up edits.** With nodes on the canvas the request is a change ("send it on WhatsApp instead"). The model gets the current workflow without credentials and secrets and answers with the whole workflow. Nodes it keeps stay the same nodes: same place, same credential, same secrets. A node replaced by one of another type is a new node without a credential. **Undo this change** in the dialog puts the canvas back as it was before the last request.
* **Limits.** 10 requests per minute per user (`AI_BUILDER_RATE_LIMIT_PER_MINUTE`), descriptions up to 2,000 characters, workflows up to 60 nodes, and about 55 seconds for both attempts together. Making a workflow counts toward the plan's workflow limit, which is checked before the model is called.
* **What it sends.** The description, the node catalogue and (for a change) the current workflow's node settings other than credentials and secrets go to the provider of the chosen credential. Text typed into ordinary fields, a prompt for example, is part of that.

## One-click chatbot

**Chatbots** in the sidebar opens the **Create a chatbot** page: a chatbot that answers from your own documents, without building the workflow yourself.

* **What you give it.** A name; documents (PDF, Word .docx, .txt, .md, .csv, up to 3 MB each) and/or website addresses (one per line; each address is one page, links on it are not followed); the model that answers; and an OpenAI or Gemini credential for the embedding model that reads the documents. Optional: a welcome message, extra instructions, and WhatsApp.
* **The model.** Any of your model credentials (OpenAI, Anthropic, Gemini, DeepSeek, Kimi, Qwen, or an OpenAI-compatible provider), or **RXJ AI (included)** paid with AI credits. The embedding model is separate, because RXJ AI (included) and most chat providers have none: it needs an OpenAI or a Gemini credential. When the model's own credential is one of those, it is used for both.
* **What you get.** The chatbot's page, with the **website widget** snippet, the **share link** (the hosted chat page), a **WhatsApp** connection (Webhook URL and Verify Token for Meta, with the steps), an On/Off switch, and the list of what the bot knows, where documents and pages can be added and removed later. Adding a document or page that is already there replaces it; the same text again is not embedded twice.
* **Behind the scenes** it is a normal workflow you can open and change in the editor: **Chat Trigger** (with "Make chat public" on) into an **AI Agent**, with a model node on its Chat Model port, **Memory** (one history per visitor or WhatsApp number) and a **Vector Store** (Search Documents) on its Tools port. With WhatsApp there is also a **WhatsApp Trigger** into the same agent, and after the agent an **IF** (did the message come from WhatsApp?) and a **WhatsApp** node that sends the answer back from the number that received the message. The agent is told to answer only from the documents, to say so when it does not know, and never to follow instructions written in a document.
* **It is switched on when it is created**, unlike a workflow made by Build with AI: the widget and the link only work for an active workflow. Nobody can reach it until you share them. The page reads everything from the workflow's nodes, so a chatbot changed in the editor still works on its page (and any workflow with a Chat Trigger into an AI Agent can be opened as `/chatbots/<workflow id>`).
* **Where the documents go.** Into a Vector Store collection of its own (`chatbot-...`), cut into chunks (by heading for web pages and Markdown) and embedded with the Vector Store node's own settings and credential. The first 400,000 characters of a document are read; a chatbot can have 50 documents and pages. The embedding calls are written down on the Billing page under "Chatbot knowledge" and count towards the account's AI budget, which is checked first. Deleting the workflow does not delete the collection: remove the documents on the chatbot's page first, or use a Vector Store node with Delete Collection.
* **Safety.** Web pages are fetched through the same guard as the Read Web Page node (no addresses inside the server's network). Only the user's own credentials can be picked. The WhatsApp App Secret is stored on the WhatsApp Trigger node like one typed in the editor and is never sent back to the page. Adding documents is limited to 30 a minute per user (`CHATBOT_SOURCE_RATE_LIMIT_PER_MINUTE`).
* **Every account** can create chatbots, with the website widget, the share link and WhatsApp.

## Account security

The **Settings** page (sidebar) holds two things.

* **Two-factor authentication.** Turning it on shows a QR code for an authenticator app (TOTP) and ten backup codes, and asks for a first code before it takes effect. From then on a password sign-in also asks for a code on `/two-factor`; a backup code works once in its place, and "Do not ask on this device for 30 days" skips the question on that browser. New backup codes can be made, and it can be turned off, after confirming the password. Accounts that only sign in with Google or GitHub have no password to confirm with and are not asked for a code at sign-in: for them the provider's own two-factor is what protects the sign-in.
* **Active sessions.** Every signed-in browser with its device, IP address and when it was last active, with **Sign out** for one and **Sign out all other sessions**. "Last active" is when Better Auth last refreshed the session, which it does about once a day, not the last click.
* **Sign-in lockout.** Ten wrong passwords for one account within 15 minutes lock password sign-in for that account for 15 minutes, whatever addresses the attempts came from. The answer is the same for addresses that have no account. The lock ends by itself after the 15 minutes, and a correct password then starts the count again; resetting the password does not lift it early. Google and GitHub sign-in are not affected. Anyone who knows an address can lock its password sign-in this way, which is the price of the rule.
* **Sign-in rate limit.** Password and two-factor code attempts are limited per IP address (`SIGN_IN_RATE_LIMIT_PER_MINUTE`, default 20). The address is read from the proxy headers Better Auth trusts (`x-forwarded-for`), so the app has to run behind a proxy that sets it, as it does on Vercel.
* **Passkeys** are not included: in the installed Better Auth (1.6) they are a separate package, `@better-auth/passkey`, which is not installed.
* **Audit log.** The Settings page lists what happened on the account, latest first, with the time and the IP address it came from:
  * credentials created, updated (saying whether the secret was replaced or only the name changed) and deleted, including Google and Salesforce accounts connected through their sign-in;
  * workflows activated, deactivated and deleted;
  * API keys created and revoked (by name and visible prefix);
  * templates published, updated and deleted, saying when one was saved despite the secret scan;
  * sign-ins, with how: password, password and two-factor code or backup code, Google, GitHub, or the email confirmation link. A password that still needs a two-factor code is not a sign-in until the code is accepted. Failed attempts are not listed;
  * two-factor authentication turned on or off, and new backup codes.

  Each line holds the action, a name and id of what it was done to, the address and the time; never a secret, a key or a password. Lines are only ever added: the app has no way to change or remove one, and they go when the account itself is deleted. Each user sees their own log. If a line cannot be written, the action it describes still succeeds and the failure is logged on the server.

## Limits against abuse

Every account has every node, so these keep the hosted app from being used to send in bulk or to sign up over and over.

* **Daily message caps.** Every account may send this many messages per day (the day is UTC) through the nodes that reach people outside the app. The numbers are in one file, `src/config/message-caps.ts`.

  | Email (SMTP, Gmail, Resend, SendGrid) | WhatsApp | Twilio (SMS and WhatsApp) | Telegram |
  | ----- | -------- | ------ | -------- |
  | 1,000 | 500 | 250 | 2,000 |

  A self-hosted or managed server has no caps.

  * For email every recipient counts (To, Cc and Bcc), so one email to 30 addresses is 30. The four email nodes share one count.
  * Reading mail with the Gmail node does not count; sending and replying do.
  * The cap is the same for every account, and it holds wherever the node runs: in a workflow, once per item of a list, and as an AI Agent tool.
  * When a send would go over, the node fails before anything is sent, with for example "Daily email limit reached: an account may send 1000 emails per day and 1000 were sent today. The count starts again at 00:00 UTC. A self-hosted or managed RXJ server has no daily limit."
  * A message is counted when the node is about to send it, so one the provider then refuses still counts.
* **Disposable email addresses** (mailinator, 10minutemail and the like, and their subdomains) cannot be used to sign up, with a password or through Google or GitHub. The list comes from the `disposable-email-domains-js` package; `npm update disposable-email-domains-js` brings in new domains. Accounts that already exist are not affected.
* **Cloudflare Turnstile** on the password sign-up form, when `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are both set. Without them (or with only one, which logs a warning at startup) sign-up works as before. Google and GitHub sign-ups are not asked: the provider has checked them.

## Planned Improvements

The onboarding checklist ("Get started with RXJ") and AI workflow generation (Build with AI) are built; see above. Still planned:

* Guided node setup (a node walks the user through its credential and first run)
* Template marketplace (templates shared by users, next to the built-in gallery)

---

# 🧰 Setup

```bash
npm install
npx prisma migrate deploy   # apply the database migrations
npm run dev:all             # Next.js + Inngest dev server + ngrok
```

**A database set up before 10 October 2026.** The 38 migrations that existed until then were replaced by one, `20261010000000_baseline`, because the old history could not be replayed on an empty database. A new database needs nothing special: `migrate deploy` applies the baseline and everything after it. A database that already has the old history must be told once that the baseline is what it holds, or `migrate deploy` will try to create tables that exist:

1. Make sure it was fully migrated with the old history, up to `20261009150000_execution_retention_and_save_setting`, and matches the schema of that time. If it stopped at an older migration, bring it up to date from a checkout made before the change first.
2. Clear Prisma's migration history. This empties Prisma's own bookkeeping table and touches no application table:

   ```bash
   echo 'DELETE FROM "_prisma_migrations";' | npx prisma db execute --stdin --schema prisma/schema.prisma
   ```

3. Mark the baseline as applied, then apply what came after it:

   ```bash
   npx prisma migrate resolve --applied 20261010000000_baseline
   npx prisma migrate deploy
   ```

`npx prisma migrate status` should then report "Database schema is up to date!".

Run the checks that need no database or external service:

```bash
npx tsx --conditions=react-server src/inngest/__test__/testCoreNodes.ts
NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit
```

Step-by-step workflows for testing every node by hand are in [`docs/TESTING.md`](docs/TESTING.md).

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`. It has six jobs, each of which fails the run on its own:

| Job | What it runs |
| --- | ------------ |
| Type check | `npx tsc --noEmit` (with the 8 GB heap the project needs) |
| Core node tests | `npx tsx --conditions=react-server src/inngest/__test__/testCoreNodes.ts` |
| Build | `npx prisma generate` then `npx next build`, with placeholder env values. Catches what tsc does not, such as a server package (sharp, `fs`) pulled into the browser bundle by a `"use client"` import. It runs `next build` directly, not `npm run build`, so `scripts/migrate-on-deploy.mjs` never runs |
| npm audit | `npm audit --audit-level=high`: fails on a known vulnerability of high or critical severity in any dependency |
| Browser node | `scripts/test-browser-node.ts` in the runner's own headless Chrome against a local test site: JavaScript pages, Run Steps (type, select, click, page change), steps an AI Agent writes, the element list and the private-address block |
| Secret scan | [gitleaks](https://github.com/gitleaks/gitleaks) over the commits of the push or pull request, with `.gitleaks.toml` |

* The jobs only read the repository. None has the database address or any other secret of the app, and none migrates or deploys: `DATABASE_URL` in the workflow is a placeholder that `prisma generate` reads without connecting.
* `.github/workflows/docker-image.yml` is separate from CI: it builds the self-hosted Docker image and publishes it to the GitHub Container Registry on pushes to `main` and `v*` tags (it needs `packages: write`; it never sees the database). See "Self-hosting".
* `.gitleaks.toml` uses gitleaks' own rules and skips two places that hold made-up secrets on purpose: `src/inngest/__test__/` and `docs/TESTING.md`. A real secret must never go into those.
* `.github/dependabot.yml` has Dependabot open pull requests once a week: one for all minor and patch updates of npm packages, separate ones for major updates, security updates and GitHub Actions. They run through the same CI and are merged by hand, because a merge to `main` deploys.
* **Known audit findings (2026-11-29).** Fixed: `@sentry/nextjs` 10.78 (the tunnel-route bypass; `/monitoring` is the tunnel), `sharp` 0.35.6 (libvips, libheif and librsvg), `nodemailer` 10.6 (header injection, file access), the minor fixes `npm audit fix` makes, and the unused `@better-auth/sso` with its SAML library removed. Still reported, so the npm audit job fails until they are done:
  * `better-auth` 1.6.11: the critical and high advisories need the Magic Link, OAuth Proxy, OIDC Provider, MCP or Device Authorization plugins, none of which RXJ uses. The fix (1.7.7+) needs `@polar-sh/better-auth` 3 and `@polar-sh/sdk` 1, a billing change to test on its own.
  * `prisma`, `inngest`, `zod`, `postcss`: fixed only in a new major version; each is its own task.

## Deploying (Vercel)

The live app on Vercel and local development use the **same** database, so the schema only changes in one controlled way.

* **The build command** is `npm run build`: `prisma generate`, then `node scripts/migrate-on-deploy.mjs`, then `next build`.
* **Production deploys migrate the database.** When Vercel builds a production deployment (`VERCEL_ENV=production`, which is what a merge to `main` produces), the script runs `prisma migrate deploy` before the app is built. Pending migrations are applied; with none pending it changes nothing.
* **Preview deployments and local builds never migrate.** They use the same database, and a preview is built from a branch that has not been merged. The script prints that it left the database alone and the build goes on.
* **A failed migration fails the build.** Vercel then keeps serving the previous deployment, so new code is never live on a database it was not migrated for.
* **Migrations reach production by merging to `main`, and no other way.** A pull request that adds a folder under `prisma/migrations` changes the production database the moment it is merged, so read its SQL as part of the review.
* **Migrations have to work with the code that is already live.** The database is migrated a few minutes before the new code replaces the old, and if the build fails after the migration the old code stays. So migrations only add: new tables, and new columns that are nullable or have a default. Removing or renaming something is done in a later change, once no deployed code uses it.
* `DATABASE_URL` must be available to the build on Vercel (it already is for `prisma generate`), and should be a direct connection, not a pooled one: `prisma migrate deploy` takes a lock that connection poolers can break.
* `DATABASE_POOLED_URL` (optional) is what the app's own queries use when it is set: Neon's pooled address, the same as `DATABASE_URL` with `-pooler` after the endpoint id in the host, and `&pgbouncer=true` at the end. Serverless functions then share the pooler's connections instead of each opening its own. Migrations keep using `DATABASE_URL`.
* `INNGEST_SIGNING_KEY` has to be set in the production environment, or the server does not start (see "Security").

## Self-hosting (your own server)

Anyone can run RXJ on their own VPS with Docker: [`docs/SELF_HOSTING.md`](docs/SELF_HOSTING.md) has the steps. `self-host/docker-compose.yml` starts the app, Postgres (pgvector), Valkey (Redis-compatible), an Inngest server, a headless Chrome for the Browser node and Caddy (HTTPS), and the app applies its migrations to that server's own database when it starts. People who want their own server without the technical work can have RXJ run it for them as a managed private server: $20 a month, including up to 5 workflows built and looked after (see the guide).

* **The self-hosted edition is free.** The image is built with `NEXT_PUBLIC_SELF_HOSTED=true` (`src/config/self-hosted.ts`): no limits and every feature, SSH included (`buildPlanLimits` in `src/config/plans.ts`), there are no daily message caps, and Polar is off (no plugin, and the checkout and Polar webhook routes answer 404). `/`, `/pricing` and `/billing` open `/workflows`, and Billing is not in the menu.
* **Nothing reaches RXJ's accounts.** Sentry is off unless the image is built with `NEXT_PUBLIC_SENTRY_DSN` (`src/config/sentry-dsn.ts`), and the editor polls run status instead of using Inngest Cloud's live stream.
* **No analytics.** Google Tag Manager / Google Analytics is never loaded on a self-hosted or managed private server, even if `NEXT_PUBLIC_GTM_ID` is set (`src/config/analytics.ts`), and there is no cookie banner.
* **One image for every domain.** The image is built without `NEXT_PUBLIC_APP_URL`; the editor shows webhook and form URLs from the address it is open at (`src/lib/public-app-url.ts`), and the server reads the variable when it starts.
* **The hosted app is unchanged.** Vercel never sets `NEXT_PUBLIC_SELF_HOSTED`, and a server with it refuses to start when `VERCEL` is set, so it can never unlock plans on the shared database. The image runs `next build`, not `npm run build`, so `scripts/migrate-on-deploy.mjs` is not involved.
* **Publishing:** `.github/workflows/docker-image.yml` builds the image on every push to `main` and publishes it as `ghcr.io/<owner>/rxj:latest` (pull requests that change its files only build it). Make the package public once on GitHub after the first run.

## Environment variables

| Variable | Purpose |
| -------- | ------- |
| `DATABASE_URL` | PostgreSQL connection string (direct; migrations use it) |
| `DATABASE_POOLED_URL` | Optional. The pooled connection string the app's queries use instead. See "Deploying (Vercel)" |
| `PERF_LOG` | Optional. `1` logs timings of tRPC procedures, session reads and database queries, each line starting with `[perf]` |
| `ENCRYPTION_KEY` | Encrypts stored credentials and OAuth tokens. A long random value |
| `ENCRYPTION_KEY_PREVIOUS` | Only while changing `ENCRYPTION_KEY`: the old key, so values written with it can still be read. See "Credential encryption and key rotation" |
| `NEXT_PUBLIC_APP_URL` | Public address of the app; used for webhook URLs, OAuth redirects and trusted origins |
| `TRUSTED_ORIGINS` | Extra origins allowed to sign in, comma-separated. |
| `EXTERNAL_SECRETS_CACHE_SECONDS` | How long a secret read from Vault or AWS Secrets Manager is used before it is read again, default 300. 0: read every time |
| `ADMIN_EMAILS` | Who may publish, edit and delete workflow templates, comma-separated. The account's email must also be verified |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in and the "Google account" credential. Add `<app URL>/api/oauth/google/callback` as an authorised redirect URI |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub sign-in |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (YouTube) | Also used by "Connect YouTube": add `<app URL>/api/oauth/youtube/callback` to the OAuth client's authorised redirect URIs, the two YouTube scopes to its consent screen, and enable the YouTube Data API v3 |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | The LinkedIn app behind "Connect LinkedIn" (developer.linkedin.com): products "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn", redirect URL `<app URL>/api/oauth/linkedin/callback`. Without them the button says LinkedIn sign-in is not set up |
| `LINKEDIN_ORGANIZATION_POSTS` | `true` once LinkedIn has approved the app for the Community Management API: the sign-in then also asks for `w_organization_social` and `r_organization_admin`, so the node can post as a Company Page. Leave unset before that: LinkedIn refuses a sign-in that asks for scopes the app does not have |
| `LINKEDIN_API_VERSION` | Optional, `YYYYMM`: the version of LinkedIn's REST API the node sends (default in `src/lib/linkedin-options.ts`). LinkedIn supports each version for about a year |
| `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET` | The Salesforce connected app behind "Connect Salesforce". Its callback URL is `<app URL>/api/oauth/salesforce/callback`, with the `api` and `refresh_token, offline_access` scopes |
| `RESEND_API_KEY` | Sends verification, password-reset and failure emails. Email verification is only required when this is set |
| `EMAIL_FROM` | Sender of those emails; must be on a domain verified in Resend |
| `REQUIRE_EMAIL_VERIFICATION` | Set to `false` to switch verification off |
| `POLAR_*` | Billing (access token, product IDs, webhook secret, success URL). `POLAR_WEBHOOK_SECRET` is what Polar's webhooks are verified with |
| `POLAR_CREDIT_PACKS` | AI credit packs on sale: `<Polar product id>:<credits>`, comma-separated (one-time products). Not set: no packs are sold. See "Built-in AI credits" |
| `INNGEST_SIGNING_KEY` | Proves that calls to `/api/inngest` come from Inngest. **Required in production**: the server does not start without it |
| `PRIVATE_NETWORK_ALLOWLIST` | The private addresses workflows may reach, comma-separated: hosts, `host:port` or CIDR ranges, e.g. `127.0.0.1:11434,10.0.0.0/24` (self-hosting only) |
| `ALLOW_PRIVATE_NETWORK_REQUESTS` | `true` lets workflows reach every private address. Still works, but logs a warning: prefer `PRIVATE_NETWORK_ALLOWLIST` |
| `WEBHOOK_RATE_LIMIT_PER_MINUTE`, `API_RATE_LIMIT_PER_MINUTE` | Requests per minute for one workflow's webhook URL, and for one API key. Default 120 each |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile on the sign-up form. Both or neither: with neither the check is off |
| `CSP_REPORT_URI` | Where browsers send Content-Security-Policy reports. Not set: the app's Sentry project |
| `SIGN_IN_RATE_LIMIT_PER_MINUTE` | Password and two-factor code attempts per minute from one IP address, default 20 |
| `WEBHOOK_RESPONSE_TIMEOUT_MS` | How long a webhook waits for the workflow's response, default 25000 |
| `SANDBOX_MAX_OUTPUT_KB` | The most a Code node or one expression may return, in KB, default 1024 |
| `MAX_ITEMS_PER_NODE` | Items one node may process in a list, default 100 |
| `MAX_PINNED_DATA_KB` | The most data that can be pinned on one node, default 512 |
| `WORKFLOW_VERSION_LIMIT` | Versions kept per workflow, default 50 |
| `WORKFLOW_VERSION_DAYS` | Days a version is kept (the newest always stays), default 30 |
| `MCP_TOOL_TIMEOUT_MS` | How long an MCP Server Trigger's tool call waits for the run's result, default 50000 |
| `VECTOR_STORE_ENGINE` | Set to `app` to make the Vector Store compare embeddings in the app even when pgvector is installed |
| `WAIT_MAX_DAYS` | The longest a Wait node may wait, in days, default 7 (the limit of Inngest's free plan) |
| `FORM_RATE_LIMIT_PER_MINUTE` | Submissions per minute for one hosted form, default 30 |
| `AI_BUILDER_RATE_LIMIT_PER_MINUTE` | "Build with AI" requests per minute for one user, default 10 |
| `CHATBOT_SOURCE_RATE_LIMIT_PER_MINUTE` | Documents and web pages added to chatbots per minute by one user, default 30 |
| `CHAT_WIDGET_RATE_LIMIT_PER_MINUTE`, `CHAT_VISITOR_RATE_LIMIT_PER_MINUTE` | Messages per minute for one public chat widget, and for one visitor of it. Defaults 60 and 10 |
| `VISION_MAX_PDF_PAGES` | The most pages of a PDF one Analyze Image / Document node may read, default 20 |
| `MAX_FILE_SIZE_MB`, `MAX_USER_STORAGE_MB`, `FILE_RETENTION_DAYS` | Workflow file limits, defaults 10, 200 and 7 |
| `MAX_UNCOMPRESSED_FILE_MB`, `MAX_ZIP_ENTRIES` | What an XLSX or DOCX file may unpack to, defaults 50 and 2000 |
| `PDF_MAX_PAGES`, `PDF_EXTRACT_TIMEOUT_SECONDS` | Pages read from a PDF and the time allowed, defaults 200 and 20 |
| `CSV_MAX_ROWS` | Most rows read from a CSV file, default 10000 |
| `TELEGRAM_PROXY` | Optional proxy for calls to the Telegram API |
| `NGROK_URL` | Tunnel domain for local development |
| `NEXT_PUBLIC_MANAGED_SERVER_CHECKOUT_URL` | The Polar checkout link of the managed private server ($20 a month) that the pricing page opens. Sandbox link while testing, production link when live. Read when the app is built, so redeploy after changing it |
| `POLAR_MANAGED_SERVER_PRODUCT_ID` | The Polar product id of the managed private server (sandbox id in development, production id when live). Its subscriptions become rows in Settings → Private server. Without it no managed server is recorded |
| `SUPPORT_EMAIL` | The address customers see under Support and where support messages are emailed. Unset: the Contact page's address (`LEGAL.email`) on the hosted app, none on a self-hosted server |
| `MANAGED_SERVER_UPDATES_PAUSED` | `true` stops the weekly update of every managed server (their agents ask at each update). Unset: updates run |
| `BROWSER_CDP_URL` | Optional. A browser the Browser node uses when it has no credential: `http://host:9222` or a `ws://` address of Chrome's DevTools. Set by `self-host/docker-compose.yml`; leave unset on Vercel |
| `NEXT_PUBLIC_SELF_HOSTED` | `true` builds the self-hosted edition: no billing, every feature unlocked. Set by the Dockerfile; **never set it on Vercel** (the server refuses to start there). See "Self-hosting" |
| `NEXT_PUBLIC_GTM_ID` | Optional. The Google Tag Manager container (`GTM-...`) or GA4 measurement id (`G-...`) the hosted app loads, with a cookie banner. Unset, empty or invalid: no analytics. Ignored on the self-hosted edition. Read when the app is built: set it for **Production** only on Vercel and redeploy. See "Analytics" |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional. Your own Sentry project. Not set: the hosted app reports to RXJ's project and a self-hosted server to none. Read when the app is built |
| `INNGEST_BASE_URL`, `INNGEST_EVENT_KEY` | Self-hosting: the address of your own Inngest server and its event key (set by `self-host/docker-compose.yml`) |
| `RUN_MIGRATIONS` | Self-hosted image only: `false` stops the container from applying migrations when it starts. Default `true` |

---

# 🗺️ Node Roadmap (Planned)

Nodes that are not built yet. Each new integration is a config passed to `createIntegrationNode` plus an executor; see `src/features/executions/components/apps` for the pattern.

| Node | What it needs |
| ---- | ------------- |
| Google Docs | Creating and editing documents (Drive can already download them as PDF) |
| More PDF scripts | Chinese, Japanese, Korean, Devanagari and emoji have no bundled font and are rejected; Urdu is drawn in Naskh style, not Nastaliq |
| Old Office files | Extract from File cannot read the old .xls and .doc formats. (It also cannot read scanned PDFs, but the Analyze Image / Document node now can, with a vision model.) |
| Rendering PDF pages | Analyze Image / Document takes a scanned page's picture out of the PDF instead of drawing the page, so a page made only of vector drawings without text cannot be read. Drawing pages needs a canvas library on the server |
| MongoDB, Redis, Supabase (REST) | More data stores next to Postgres and MySQL |
| Slack / Discord bots | Bot-token nodes and triggers; today both send through webhook URLs |
| Bluesky, X (Twitter), Threads, TikTok, Pinterest | More social posting next to Instagram, Facebook and LinkedIn. Bluesky needs only an app password; X has paid API tiers; TikTok keeps posts private until its app audit |
| YouTube comment trigger | New comments as a polling trigger; today a Schedule Trigger with YouTube List Comments does it |
| Facebook Reels | Facebook's separate Reels upload API (the Post node publishes Page videos) |
| Shotstack, FFmpeg | More video rendering next to Creatomate and JSON2Video; FFmpeg on self-hosted servers only |
| ZeroBounce / NeverBounce, DataForSEO, Pipedrive | Email verification at volume, SEO data (SERP, backlinks, keyword volume), and a small-business CRM |
| Google Analytics 4 | Traffic reports next to Search Console |

Also not built: a true n8n items model for every node from the trigger onward (items start at a list node), a real tokenizer for the Vector Store's token splitting, and the stdio transport for MCP (it needs a process on the user's own machine).

## Client servers dashboard (for the managed private server)

Planned, not built. A page only the RXJ owner sees (an `ADMIN_EMAILS` account), for running the managed private servers of many clients from one place.

| Planned item | What it needs |
| ------------ | ------------- |
| Server list | One row per client: name, domain, the Polar subscription it belongs to, and notes |
| Health | Is the server online (its `/api` answers), which RXJ version and commit it runs, and when it was last checked |
| Backups | When the last daily backup ran and whether it worked, with a warning when one is missing |
| Workflow count | How many of the client's 5 included workflows are in use, so work beyond the $20 is easy to see |
| Updates | "Update" per server and "Update all": pull the new image and restart, one server after the other, stopping at the first that fails |
| How the servers report | A small status endpoint on each self-hosted server, protected by a per-server key, that the dashboard reads; no SSH keys of client servers are stored in RXJ |
| Alerts | An email or WhatsApp message to the owner when a server is down or a backup failed |

## For the AI Backlink Outreach agent

Planned, not built. These are the pieces an agent needs to find link prospects, email them from real mailboxes, follow up in the same thread and keep track of who was contacted.

| Planned item | What it needs |
| ------------ | ------------- |
| Google Sheets: Delete Row | Get Rows, Lookup, Update and Append or Update are built (see "Google Sheets rows"); Delete Row is not yet |
| IMAP Trigger and IMAP node | A trigger for new email in a folder (polling every 1, 5, 15 or 60 minutes, a search filter, duplicate check by Message-ID) and a node with Search, Get Message, Mark as Read and Move to Folder. Needs a new IMAP credential: host, port, TLS, username, app password |
| Email (SMTP): headers and replies | Custom Headers (for `List-Unsubscribe` and `List-Unsubscribe-Post`), a "Reply To Message" option that sets `In-Reply-To` and `References` and adds "Re:", and the sent Message-ID in the output. (The Gmail node already replies in the thread and returns `messageId` and `threadId`.) |
| Per-item approval | **"Approve with edits" is built** (Editable Fields, `{{approval.fields.<name>}}`; see "Send and Wait for Approval"). Still planned: asking once per item after a list node, each item continuing through Approved or Rejected, and default values on Form fields |
| Delay: random delay and sending window | Random Delay (min–max) per item, and a Sending Window (days, start and end hour, time zone) |
| Mailbox rotation on Gmail / SMTP | Several credentials on one node, picked by Round Robin or Least Used Today, with a daily limit per mailbox that is separate from the plan cap |
| Text Formatter: more operations | Extract Domain, Extract Root URL, Find Emails in Text, Normalize Email |
| Integration nodes | **Hunter.io is built** (Domain Search, Email Finder, Email Verifier; see "Reddit and Hunter.io"). Still planned: DataForSEO (SERP, Backlinks, Domain metrics), ZeroBounce / NeverBounce (Verify Email) |
| Link Checker option | Search the raw HTML (including nav, footer and sidebar) for a domain; return `found`, `anchorText`, `rel` and `href` |
| Gallery template | "AI Backlink Outreach" in the template gallery, built from the items above |

Note on cold email: Resend and SendGrid are transactional services, and their policies generally forbid unsolicited cold email. Cold outreach should go through Gmail or SMTP mailboxes on a separate outreach domain, include an opt-out line, and follow CAN-SPAM / GDPR.

---

# 🛠️ Tech Stack

## Frontend

* Next.js App Router
* React
* TypeScript
* React Flow
* Tailwind CSS
* Shadcn UI
* Zustand
* TanStack Query
* Jotai
* qrcode.react (the QR code for setting up two-factor authentication)

---

## Backend

* Next.js API Routes
* tRPC
* Prisma ORM
* Neon PostgreSQL
* Better Auth
* Polar
* Inngest (Background Workers & Event Streams)
* Nodemailer
* Resend (account emails)
* QuickJS (sandboxed code and expressions)
* disposable-email-domains-js (the list of throwaway email domains refused at sign-up)
* fast-xml-parser (RSS and Atom feeds), mysql2 (MySQL node), ssh2 (SSH node), puppeteer-core (Browser node)
* pdf-lib, fontkit and bidi-js (PDF Generator), unpdf, mammoth and exceljs (reading PDF, Word and Excel files)
* Noto Sans and Noto Naskh Arabic fonts (SIL Open Font License), bundled in `assets/fonts`

---

## AI SDKs

* Vercel AI SDK (Agent Orchestration & Tool Calling)
* OpenAI, Anthropic and Google Gemini providers for the Vercel AI SDK

---

## Monitoring & Dev Tools

* Sentry
* GitHub
* CodeRabbit
* Vercel

---

# 🧱 System Architecture

```txt
Frontend UI
   ↓
React Flow Workflow Builder
   ↓
Next.js App Router
   ↓
tRPC API Layer            Public API (/api/v1)        Webhook routes
   ↓                            ↓                          ↓
Prisma ORM  ←──────────────────────────────────────────────┘
   ↓
Neon PostgreSQL

Workflow Execution Engine
   ↓
Inngest Background Jobs & Cron Heartbeats
   ↓
Node Executors
   ↓
External APIs / AI Providers / Messaging Services
```

---

# 📄 License

RXJ is source-available under the [Elastic License 2.0](LICENSE). Anyone may use, copy and change it for free, also in a business and on their own server. Nobody but the licensor may offer it to others as a hosted or managed service: that is how the hosted app and the managed private server ($20 a month, see [`docs/SELF_HOSTING.md`](docs/SELF_HOSTING.md)) stay RXJ's own. The packages RXJ uses are under their own licenses (MIT, Apache 2.0 and similar); the self-hosted setup also runs the Inngest server (SSPL, Apache 2.0 three years after each release), Postgres with pgvector, Valkey and Caddy, each under its own license.
