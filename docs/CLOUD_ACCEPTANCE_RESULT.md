# OPC Cloud Multiplayer Acceptance Result

## V2.3.1 Current Work Consistency Acceptance

- Date: `2026-08-13`
- Branch: `codex/v23-experience-foundation`
- Migration 011: `REMOTE APPLIED`; history `001-011 CONFIRMED`.
- Live due-notification function: `SECURITY DEFINER`, fixed `search_path`, only `service_role` may execute.
- Real authenticated owner/member archive flow: `PASS`.
- Before archive, the member could see the trace task; after archive it left member Top 3/current pools and owner management attention.
- The archived project and task remained readable in project history; task status remained `planned`.
- Owner team perspective: `PASS`; normal member requesting team perspective was forced to mine: `PASS`.
- Service role used to bypass business acceptance: `NO`.
- Invalid unread due notifications: `0`; invalid pending/processing outbox rows: `0`.

## Run

- Version: `V2.2.4 Notification Trigger Security Closure`
- Branch: `codex/v2.2.4-notification-rls-closure`
- Baseline commit: `91f9756d45387b14d467defe1b61e41fed84f8c3`
- Implementation commit: `ee641911f79d7f7425bcc48d9b7aca54691bdfaa`
- Demo run ID: `20260808060732`
- Demo workspace ID: `520d345c-73d9-44b3-8649-b760cb904333`
- Date: `2026-08-11`

## Environment

- Application: `http://127.0.0.1:3002`
- Supabase project: `vijucpzkomybahtpeadw.supabase.co`
- Sessions: six independent existing Demo cloud-auth sessions.
- Existing six Demo users and historical Demo data were preserved.
- No cleanup ran, no second Demo organization was seeded, and Vanya was not added.
- No passwords, tokens or service-role credentials are recorded here.

## Summary

- Automated tests: `76/76 PASS`
- Production build: `PASS`
- Migration 010 local: `PRESENT`
- Migration 010 remote: `APPLIED`; remote migration history confirms `001` through `010`.
- Authenticated notification/outbox security smoke: `PASS`
- Direct client notification forgery: `DENIED (HTTP 403)`
- Direct client outbox forgery: `DENIED (HTTP 403)`
- C–H real multiplayer acceptance: `PASS`
- Unresolved P0: `0`
- Unresolved P1: `0`

## Security closure

Migration `010_v224_notification_trigger_security.sql` removes the unsafe generic insert policies and revokes direct insert privileges for `notifications` and `notification_outbox`. The six controlled trigger functions now run as `SECURITY DEFINER` with `search_path = public, pg_temp`, while validating the originating workspace, task, recipient and membership relationships before writing.

| Check | Status | Evidence |
|---|---|---|
| `notify_task_assignment` | PASS | Cross-user assignment commits only when task, assignee and workspace membership match. |
| `notify_task_collaborator_added` | PASS | Collaborator notification validates the collaborator, task and workspace relationship. |
| `notify_task_waiting_on_user` | PASS | Waiting notification validates the target user against the task workspace. |
| `notify_comment_mention` | PASS | Mention notification validates comment author, recipient and workspace membership. |
| `notify_codex_status` | PASS | Recipient is derived from a same-workspace task/project relationship and validated membership. |
| `enqueue_notification_outbox` | PASS | Outbox rows can only originate from a real inserted notification whose recipient belongs to its workspace. |
| Function execution surface | PASS | Trigger function execution is revoked from `PUBLIC`, `anon`, `authenticated` and `service_role`; live ACLs expose only the owner. |
| Client forgery boundary | PASS | Real authenticated REST inserts into notifications and outbox return HTTP 403. |
| Existing read/update boundary | PASS | Only self-read/self-update notification policies and outbox-read policy remain. |

## Real authenticated C–H acceptance

- Trace task: `9aef034b-b8ad-4c4f-88d0-94484d969cfe`
- WorkResult: `91dfd5b7-6d8c-415b-ae10-58d0a585823c`

| Case | Status | Evidence |
|---|---|---|
| C | PASS | Content lead created and assigned the trace task to content operations, added design lead as collaborator, and exact assignment/collaboration notifications and outbox rows committed. |
| D | PASS | Content operations set and cleared `waiting_on` design lead; blocker, pool placement, notification and event persisted correctly. |
| E | PASS | Collaborator removal updated the event and pool without misattribution. |
| F | PASS | Content operations completed the task; the WorkResult retained correct actor/workspace attribution and the task left active pools. |
| G | PASS | Review evidence was visible; owner/admin could access Management while a normal member was denied. |
| H | PASS | Fresh content lead, content operations and design lead sessions converged on the same final state without cache or workspace leakage. |

All business mutations in the database smoke test ran under a real `authenticated` role and JWT context. Service role was not used to bypass the acceptance path.

## Decision

`V2.2.4 PASS — V2.3 MAY START`

V2.3 was not started in this execution.
