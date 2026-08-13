# OPC Current State

Current stable branch:

`main`

Current product stage: **V2.3.1 Current Work Consistency Hotfix is IMPLEMENTED / ACCEPTED on top of V2.3 Experience Foundation. V2.4 AI Work Coach remains planned and unimplemented.**

## 0. V2.3.1 Current Work Consistency Hotfix

- one current-work selector across personal, team, AI and management surfaces;
- unfinished standalone routine/adhoc work remains current;
- project work is current only under active/waiting projects;
- closing/done/archived and orphaned project tasks leave current work without status mutation;
- project history, events, results and archived task detail remain available;
- personal and cloud due notifications use the same boundary;
- Migration 011 is remotely applied; history 001-011 confirmed;
- `npm test`: `82/82 PASS`; `npm run build`: `PASS`;
- real authenticated owner/member archive flow: `PASS`, service role bypass: `NO`.

## 1. V2.3 Experience Foundation

- shared core navigation: Today / Projects / Review / AI Assistant;
- personal tools retained under Workflows & Tools;
- mine / team perspective switch, restricted to owner/admin for team scope;
- personal and team surfaces use one read-only presentation model;
- Today is now Top 3, four collaboration pools, exceptions, one existing AI suggestion and project movement;
- calendar and timeline live under Projects;
- `/management/[id]` redirects to the authorized team perspective;
- no migration or data-semantic change;
- `npm test`: `78/78 PASS`;
- `npm run build`: `PASS`;
- 1440x900 / 1024x768 / 390x844: no horizontal overflow;
- real authenticated owner team perspective: `PASS`;
- real authenticated member forced to mine perspective: `PASS`;

---

## 2. Released baseline

Accepted release baseline:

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

## 3. Multiplayer collaboration layer now included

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

## 4. Release rule

There is **no active implementation plan** after the V2.3.1 acceptance.

Until a new Active Plan is explicitly approved:

- do not start V2.4 AI Work Coach;
- do not redesign Today, Projects, Review, AI or Settings;
- do not add new product features;
- do not create a new migration unless a real P0/P1 requires it;
- do not reseed or delete the existing six Demo accounts;
- preserve the current Demo Workspace and acceptance evidence.

Only a confirmed defect may reopen the multiplayer layer.

---

## 5. Acceptance conclusion

On `2026-08-12`, the user independently reviewed the GitHub branch/commit chain, Migration 010 security model, authenticated SQL smoke coverage and recorded C–H multiplayer evidence, then formally accepted V2.2.4.

Accepted result:

- V2.2.4: `PASS`;
- multiplayer collaboration foundation: `RELEASED / ACCEPTED`;
- unresolved P0: `0`;
- unresolved P1: `0`;
- V2.3 Experience Foundation: `IMPLEMENTED / ACCEPTED`;
- V2.3.1 Current Work Consistency Hotfix: `IMPLEMENTED / ACCEPTED`;
- V2.4 AI Work Coach: `PLANNED`, not automatically implemented.

---

## 6. Next version gate

V2.4 planning may begin. Implementation requires a new explicit Active Plan.

If a later production/manual test finds a P0 or P1 in the released multiplayer layer, create a narrowly scoped V2.2.5 hotfix plan from factual reproduction evidence.

---

## 7. Product boundary

OPC remains an AI Work OS for employee work and team collaboration. It is not CRM, customer/student data management, attendance tracking, generic OA or employee surveillance.

North star:

> Employees know what to do today; collaborators know what needs them; managers know where intervention is needed; AI learns from real work evidence without silently changing real work state.
