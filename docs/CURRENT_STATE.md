# OPC Current State

Current working branch:

`codex/v2.2.4-notification-rls-closure`

Current product stage: **V2.2.3 privacy closure passed, but full multiplayer acceptance exposed one P0 in the cross-user notification/outbox RLS chain. V2.2.4 is ACTIVE. V2.3 has not started.**

---

## 1. Already accepted

### V2.2 collaboration engineering

- Migration 009 applied to cloud Supabase;
- Today planned-date semantics fixed;
- assignee / collaborator / waiting-on work pools implemented;
- collaborator clear-all fixed;
- collaboration events and notification logic implemented;
- Management AI raw-state wiring fixed;
- workspace-local date semantics unified;
- cross-workspace result isolation hardened;
- team navigation consolidated.

### V2.2.2 account and team administration

- current account and logout/account switching;
- personal + team workspace listing;
- team workspace creation;
- owner/admin member provisioning and existing-account attachment;
- department, position, manager and role administration;
- member removal without deleting Auth account or personal workspace;
- server-enforced `app_metadata.must_change_password` flow;
- provisioning compensation Saga;
- owner protection and admin restrictions;
- Vanya remains outside the Demo Workspace.

### V2.2.3 member privacy

Implementation commit: `44c49676afac06eae873c0a8c4330df942f41ecd`

Accepted behavior:

- Owner/Admin receive full member administration rows;
- normal Member receives their own full row;
- normal Member receives only coworker collaboration-directory fields: user id, display name, department and position;
- coworker email, system role and manager ID are removed at the shared server snapshot boundary;
- `/api/team/workspaces/:workspaceId` uses the same protected snapshot path;
- automated test result: `72/72 PASS`;
- build: `PASS`;
- A1–A6 identity/scope/privacy: PASS;
- B1–B4 organization permissions: PASS.

---

## 2. Unresolved P0 discovered by real multi-session acceptance

V2.2.3 C failed when `演示·内容主管` attempted to create the required trace task assigned to `演示·内容运营`.

Observed result:

- task insert returned HTTP 403;
- transaction rolled back;
- no partial trace task was committed;
- D–H could not continue.

Root boundary:

1. normal authenticated business mutation writes a task;
2. `tasks_assignment_notification` calls `notify_task_assignment()`;
3. that trigger inserts a notification for another user;
4. `notifications_feishu_outbox` then calls `enqueue_notification_outbox()`;
5. these trigger functions currently execute under the caller's RLS context;
6. `notifications` has recipient-scoped read/update policies but no generic authenticated client INSERT policy;
7. `notification_outbox` has recipient-scoped read policy but no generic client INSERT policy;
8. therefore the trusted cross-user trigger chain is rejected by RLS.

This restrictive client RLS is desirable. The fix must not let clients forge notifications or outbox rows.

---

## 3. Active objective

Active plan:

`docs/exec-plans/active/V2.2.4.md`

V2.2.4 must:

1. create Migration 010 for trusted notification/outbox trigger execution;
2. keep direct client notification/outbox insertion denied;
3. use narrowly scoped `SECURITY DEFINER` trigger functions with fixed search path and membership/relationship validation;
4. apply Migration 010 to the existing cloud Supabase project;
5. reproduce the original assignment transaction with authenticated caller context;
6. rerun the real C–H collaboration flow using the same six Demo accounts;
7. finish with zero unresolved P0 and zero unresolved P1 before V2.3 may begin.

---

## 4. Demo acceptance state

Existing Demo data must be preserved:

- Demo run ID: `20260808060732`
- Demo workspace ID: `520d345c-73d9-44b3-8649-b760cb904333`
- six existing Demo Auth users;
- Vanya remains outside the Demo Workspace.

Do not reseed another six-account organization.

---

## 5. Version gate

Only when V2.2.4 records all of the following may the next version be considered:

- Migration 010 applied;
- authenticated assignment transaction PASS;
- direct client notification forgery DENIED;
- direct client outbox forgery DENIED;
- `npm test` PASS;
- `npm run build` PASS;
- C–H real multi-session acceptance PASS;
- unresolved P0 = 0;
- unresolved P1 = 0.

Then Codex may report:

`V2.2.4 PASS — V2.3 MAY START`

Codex must not implement V2.3 automatically.

---

## 6. Product boundary

OPC remains an AI Work OS for employee work and team collaboration. It is not CRM, customer/student data management, attendance tracking, generic OA or employee surveillance.

North star:

> Employees know what to do today; collaborators know what needs them; managers know where intervention is needed; AI learns from real work evidence without silently changing real work state.
