# OPC Cloud Multiplayer Acceptance Result

## Run

- Version: `V2.2.3 Multiplayer Privacy Closure & Full Acceptance`
- Branch: `codex/v2.2.3-multiplayer-privacy-acceptance`
- Implementation commit: `44c4967`
- Demo run ID: `20260808060732`
- Demo workspace ID: `520d345c-73d9-44b3-8649-b760cb904333`
- Date: `2026-08-10`

## Environment

- Application: `http://127.0.0.1:3002`
- Supabase project: `vijucpzkomybahtpeadw.supabase.co`
- Sessions: six independent Demo cloud-auth sessions plus one non-destructive Vanya magic-link session.
- Existing six Demo users and all historical Demo data were preserved.
- No passwords, tokens or service-role credentials are recorded here.

## Summary

- Automated tests: `72/72 PASS`
- Production build: `PASS`
- Member Directory privacy contract: `PASS`
- A1–A6 identity/scope: `PASS`
- B1–B4 organization permissions: `PASS`
- C collaboration task creation: `FAIL (P0)`
- D–H: `BLOCKED_BY_C`
- Unresolved P0: `1`
- Unresolved P1: `0`
- Overall V2.2.3: `FAIL`
- V2.3: `NOT_STARTED`

## Automated evidence

| Check | Status | Evidence |
|---|---|---|
| Owner/admin member rows | PASS | Full coworker email, system role, manager and administration fields remain available. |
| Member self row | PASS | Own email, role, manager, department and position remain available. |
| Member coworker rows | PASS | Server whitelist returns only workspace/user IDs, department, position and display name. |
| Team GET API path | PASS | `/api/team/workspaces/:workspaceId` uses the protected `readWorkspaceSnapshot` path. |
| Existing authorization regressions | PASS | Owner protection, admin/member denial, password gate, Saga and V2.2 selector tests remain green. |

## Real multi-session acceptance

| Case | Status | Evidence |
|---|---|---|
| A1 | PASS | Demo owner authenticated in an independent real cloud session. |
| A2 | PASS | All five non-owner Demo users authenticated independently, including normal members. |
| A3 | PASS | Owner and normal member each see their own personal workspace plus the shared Demo workspace. |
| A4 | PASS | A real Vanya session neither lists nor can GET the Demo workspace; no membership was added. |
| A5 | PASS | Normal-member app GET cannot retrieve coworker email, system role or manager ID, while public directory fields remain. |
| A6 | PASS | Owner and admin app GET retain full member administration detail. |
| B1 | PASS | Owner sees the existing six members and five departments. |
| B2 | PASS | Normal-member Settings renders one full organization card for self and no coworker email. |
| B3 | PASS | Forged member role, organization and removal requests each return HTTP 403. |
| B4 | PASS | Admin attempts to demote, modify or remove the owner fail; the owner row remains unchanged. |
| C | FAIL (P0) | `演示·内容主管` cannot create the required assigned trace task: the task/assignment-notification transaction returns HTTP 403 and rolls back. |
| D | BLOCKED_BY_C | Waiting handoff cannot start without the required trace task. |
| E | BLOCKED_BY_C | Task-specific events and notifications cannot be accepted without the required trace task. |
| F | BLOCKED_BY_C | Normal completion and WorkResult flow cannot start without the required trace task. |
| G | BLOCKED_BY_C | The required acceptance task/result state does not exist for management verification. |
| H | BLOCKED_BY_C | The required sequential mutation chain cannot converge across three sessions. |

## Unresolved P0

### Assigned task creation is rolled back by the notification/outbox RLS chain

- Actor: `演示·内容主管` (`admin`).
- Action: create `[ACCEPTANCE V2.2.3] 跨账号协作闭环`, assign it to `演示·内容运营`, and plan it for today through the normal team backend adapter.
- Expected: task, assignment event and targeted notification commit atomically.
- Actual: Supabase returns HTTP 403; no task is committed.
- Reproduction: a transaction-scoped PostgreSQL reproduction with `role=authenticated` confirms the actor is a Demo workspace member, then the assignment notification/outbox RLS chain rejects the insert and rolls back the transaction.
- Root boundary: cross-user notification triggers use the caller's RLS context; the notification/outbox policies cannot safely read the recipient-owned notification needed by the trigger chain.
- Severity: `P0`, because the required real cross-account collaboration flow cannot create an assigned task.

## Decision

`V2.2.3 FAIL — V2.3 MUST NOT START`

Recommended next step: create a narrowly scoped V2.2.4 Active Plan that repairs and tests the cross-user notification/outbox write path without widening notification read visibility, then rerun C–H with the same six Demo accounts.
