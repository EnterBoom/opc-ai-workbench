# OPC Current State

Last reviewed against branch:

`feat/v2.2-collaboration-loop`

Latest V2.2 acceptance record commit:

`dd903f433cbb85b92d4c3c899644a49b4542d8c6`

Current product stage: **V2.2.2 account/team administration closure implemented and accepted; V2.3 has not started.**

---

## 1. V2.2 engineering acceptance already passed

According to `docs/CODEX_RESULT.md` on the V2.2 implementation branch:

- Migration 009: PASS and applied to cloud Supabase;
- `npm test`: 57/57 PASS;
- `npm run build`: PASS;
- project-created tasks no longer default into Today;
- Today quick-add uses workspace-local date;
- assignee / collaborator / waiting-on work pools are separated;
- collaborators can be fully cleared;
- collaboration work events are appended;
- collaborator / waiting notifications are generated;
- manager AI receives raw normalized state;
- Asia/Shanghai date semantics are unified;
- cross-workspace snapshot isolation is hardened;
- full organization administration is removed from the main Today flow;
- team navigation is consolidated;
- personal workspace, Runner, Knowledge and Feishu regression tests passed.

These are engineering facts, not proof that six independent real users behave correctly in the deployed application.

---

## 2. V2.2.1 result

Six real cloud accounts and a shared Demo Workspace were seeded successfully. The Vanya account remains isolated, but the expected account/workspace/member administration entry does not exist. This is recorded as a P1 and must be fixed before multiplayer acceptance closes.

Required proof:

1. six independent Supabase Auth users can log in;
2. every user has a personal workspace plus one shared demo team workspace;
3. personal/team data does not leak across scopes;
4. departments, positions and direct-manager relationships are correct;
5. owner/admin permissions and normal-member restrictions work on the server;
6. assignee work appears under primary work;
7. collaborator work appears under `我协作`;
8. waiting-on work appears under `等我处理` for the target user;
9. cross-account task mutations persist after refresh;
10. collaboration add/remove and waiting changes notify the correct person;
11. work-result attribution and Review are correct;
12. management dashboard is available only to authorized roles;
13. multi-session refresh converges to the same cloud state.

---

## 3. Current active plan

`docs/exec-plans/active/V2.2.2.md`

Acceptance protocol:

`docs/CLOUD_MULTIPLAYER_ACCEPTANCE.md`

Result ledger:

`docs/CLOUD_ACCEPTANCE_RESULT.md`

Cloud demo utilities:

- `scripts/cloud-demo-seed.mjs`
- `scripts/cloud-demo-cleanup.mjs`

---

## 4. Version gate

Do not start V2.3 only because V2.2 unit tests passed.

Decision rule after V2.2.1:

### Zero P0 + zero P1

Proceed to:

`V2.3 — AI Work Coach`

### Any P0 / P1

Create:

`V2.2.2 — Cloud Collaboration Fix`

The next implementation plan must be based on recorded cloud acceptance evidence, not assumptions.

---

## 5. Product boundary remains unchanged

OPC remains an AI Work OS for employee work and team collaboration.

It is not:

- CRM;
- student/customer data system;
- attendance/online-time monitor;
- generic OA;
- AI activity ranking system.

North star remains:

> Employees know what to do today; collaborators know what needs them; managers know where intervention is needed; AI learns from real work evidence without silently changing real work state.
