# OPC Current State

Current stable branch:

`main`

Current product stage: **V2.2.4 multiplayer collaboration foundation is FROZEN for manual user acceptance. V2.3 has not started.**

---

## 1. Frozen baseline

Release baseline before manual acceptance:

- implementation commit: `ee641911f79d7f7425bcc48d9b7aca54691bdfaa`;
- acceptance/documentation commit: `7bcb95aaa4c24579bb126c4f6dc4b3fcc01f2a0c`;
- Migration 010 is present in the repository;
- Codex recorded remote migration history `001–010 CONFIRMED`;
- `npm test`: `76/76 PASS`;
- `npm run build`: `PASS`;
- real multi-account C–H acceptance: `PASS`;
- unresolved P0: `0`;
- unresolved P1: `0`.

GitHub source review confirms that Migration 010 keeps direct authenticated INSERT to `notifications` and `notification_outbox` denied while controlled notification/outbox trigger functions run as validated trigger-only `SECURITY DEFINER` functions.

---

## 2. Multiplayer collaboration layer now included

### Identity / workspace / organization

- personal and team workspaces;
- owner / admin / member roles;
- member provisioning and existing-account attachment;
- department, position and direct-manager relationships;
- first-login password change gate;
- owner protection and admin restrictions;
- normal-member directory privacy boundary;
- Vanya remains isolated from the Demo Workspace.

### Work collaboration

- Today planned-date semantics;
- project / routine / adhoc work;
- assignee / collaborator / waiting-on work pools;
- collaborator add/remove;
- waiting-on set/clear and blocker flow;
- work events;
- targeted assignment / collaboration / waiting notifications;
- notification outbox / Feishu delivery path;
- WorkResult attribution;
- Review evidence;
- Management authorization and management view;
- account/session snapshot isolation.

### Security closure

- client notification forgery denied;
- client outbox forgery denied;
- cross-workspace assignee/collaborator/waiting targets rejected;
- notification trigger execution is database-controlled rather than client-writable.

---

## 3. Freeze rule

There is **no active implementation plan** during this freeze.

Until the manual acceptance round is completed:

- do not start V2.3;
- do not redesign Today, Projects, Review, AI or Settings;
- do not add new product features;
- do not create a new migration unless a real P0/P1 found in manual testing requires it;
- do not reseed or delete the existing six Demo accounts;
- preserve the current Demo Workspace and acceptance evidence.

Only a confirmed manual-test defect may reopen the multiplayer layer.

---

## 4. Manual acceptance gate

The next user action is a real manual product test using multiple accounts.

Recommended minimum path:

1. log in with owner/admin and at least two normal member accounts using independent browser sessions;
2. confirm each account sees the correct personal + team workspace scope;
3. create a task for another member;
4. add a collaborator;
5. set and clear `waiting_on` for a third member;
6. verify `我主责`, `我协作`, `等我处理`, and `我等待别人` are correct across accounts;
7. verify assignment / collaboration / waiting notifications reach only the intended users;
8. remove a collaborator and confirm the work pool/event updates;
9. complete the task and confirm WorkResult attribution;
10. verify Review and Management show the expected final evidence and authorization;
11. refresh all sessions and confirm the final state converges without cross-account leakage.

Record any issue with reproduction steps and classify it as P0 / P1 / P2.

---

## 5. Next version gate

### If manual acceptance has P0 = 0 and P1 = 0

The multiplayer collaboration layer remains sealed and V2.3 planning may begin.

### If manual acceptance finds P0 or P1

Create a narrowly scoped `V2.2.5` hotfix plan from the real evidence. Do not enter V2.3 until that fix is accepted.

---

## 6. Product boundary

OPC remains an AI Work OS for employee work and team collaboration. It is not CRM, customer/student data management, attendance tracking, generic OA or employee surveillance.

North star:

> Employees know what to do today; collaborators know what needs them; managers know where intervention is needed; AI learns from real work evidence without silently changing real work state.
