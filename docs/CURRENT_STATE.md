# OPC Current State

Current working branch:

`codex/v2.2.3-multiplayer-privacy-acceptance`

Baseline implementation:

`codex/v2.2.2-account-workspace-admin` at commit `6b04c6715f9506592a66d38c1f49499d417e42be`

Current product stage: **V2.2.2 account/workspace/member administration passed; V2.2.3 privacy closure and full multiplayer acceptance is ACTIVE. V2.3 has not started.**

---

## 1. What is already accepted

### V2.2 collaboration engineering

- Migration 009 applied to cloud Supabase;
- Today planned-date semantics fixed;
- assignee / collaborator / waiting-on work pools implemented;
- collaborator clear-all fixed;
- collaboration events and notifications implemented;
- Management AI raw-state wiring fixed;
- workspace-local date semantics unified;
- cross-workspace result isolation hardened;
- team navigation consolidated.

### V2.2.2 account and team administration

Verified implementation includes:

- current account display and logout/account switching;
- personal + team workspace listing;
- team workspace creation;
- owner/admin member provisioning or existing-account attachment;
- department, position, direct-manager and system-role administration;
- remove-membership without deleting Auth account or personal workspace;
- `app_metadata.must_change_password` as the server authority;
- unified server-side first-login password gate;
- temporary password shown once only in the current client state;
- provisioning compensation Saga across Auth / personal scope / membership / org / finalize failures;
- owner protection and admin restrictions;
- Vanya remains isolated from the Demo Workspace;
- Demo owner/member cloud login and account/team administration acceptance passed.

Latest V2.2.2 automated result recorded by Codex:

- `npm test`: 69/69 PASS;
- `npm run build`: PASS;
- Migration 010: NOT_CREATED.

---

## 2. Remaining P1 discovered in review

V2.2.2 correctly hides other members' administration cards in the normal-member Settings UI, but the existing server snapshot still loads and returns full `workspace_members` details for every coworker.

A normal member can therefore potentially retrieve another member's:

- email;
- system role;
- manager_id;
- complete organization administration fields;

through `GET /api/team/workspaces/:workspaceId`, even when the UI does not render them.

This is a **server-boundary privacy gap**, not a new product feature request.

Required rule:

> Owner/Admin receive the full member administration directory. A normal Member receives their own full row plus a minimal coworker directory needed for collaboration: user id, display name, department and position. Other members' email, system role and reporting line must not be exposed.

---

## 3. Active objective

Active plan:

`docs/exec-plans/active/V2.2.3.md`

V2.2.3 has exactly two goals:

1. close the member-directory privacy gap at the existing server snapshot boundary;
2. execute the full real multi-account collaboration acceptance flow using the existing six-user Demo Workspace.

Existing Demo evidence:

- Demo run ID: `20260808060732`
- Demo workspace ID: `520d345c-73d9-44b3-8649-b760cb904333`
- six Demo Auth users must remain intact;
- Vanya must remain outside that workspace.

---

## 4. Full multiplayer acceptance still required

The complete release gate must prove with independent real sessions:

1. identity/workspace isolation;
2. owner/admin versus member organization permissions;
3. member-safe coworker directory payload;
4. content lead creates a cross-account task;
5. content operator receives it as primary work;
6. design lead receives it as collaborator work;
7. waiting-on handoff appears in the correct user's `等我处理` pool;
8. waiting-for-others appears for the assignee;
9. collaboration / waiting notifications reach only intended users;
10. collaborator add/remove and waiting transitions persist and append events;
11. WorkResult attribution is correct;
12. Review reflects the real result;
13. Management is authorized only for owner/admin;
14. owner/content/design independent sessions converge after refresh;
15. snapshot cache never crosses accounts.

Do not mark unexecuted browser/session cases PASS based only on unit tests.

---

## 5. Version gate

### V2.2.3 PASS

Only when:

- automated tests PASS;
- build PASS;
- member privacy contract PASS;
- owner/admin full member administration still works;
- complete multiplayer acceptance has zero unresolved P0 and zero unresolved P1.

Then report:

`V2.2.3 PASS — V2.3 MAY START`

Do not implement V2.3 automatically.

### Any P0 / P1 remains

Create a narrowly scoped:

`V2.2.4`

based on the recorded real failure evidence.

---

## 6. Product boundary remains unchanged

OPC remains an AI Work OS for employee work and team collaboration.

It is not:

- CRM;
- customer/student data system;
- attendance/online-time monitor;
- generic OA;
- employee surveillance system.

North star remains:

> Employees know what to do today; collaborators know what needs them; managers know where intervention is needed; AI learns from real work evidence without silently changing real work state.
