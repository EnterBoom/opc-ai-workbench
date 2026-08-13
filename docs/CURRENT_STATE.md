# OPC Current State

Current stable branch:

`main`

Current product stage: **V2.2.4 multiplayer collaboration foundation is FROZEN / ACCEPTED. V2.2.5 Team Onboarding UX is IMPLEMENTED / READY FOR REVIEW. V2.3 AI Work Coach is NOT_STARTED.**

## 0. Active implementation

- Active plan: `docs/exec-plans/active/V2.2.5.md`.
- Scope: team-member entry, account provisioning UX, first-login password flow and self-signup gate.
- Migration: `NONE`; migrations 001-010 must remain unchanged.
- Collaboration foundation changes: `NONE`.
- Target branch: `fix/v2.2.5-team-onboarding-ux`.
- Dedicated `/settings/members` entry and one-time account handoff: `PASS`.
- Real first-login password-change and Team Workspace redirect: `PASS`.
- Self-signup UI/API disabled by default: `PASS`.
- Normal-member forged member-administration requests: `403 PASS`.
- Existing six Demo accounts: `6/6 LOGIN PASS`; no reseed or cleanup.
- `npm test`: `80/80 PASS`; `npm run build`: `PASS`.
- Company public-tunnel test: `NOT_RUN — TUNNEL NOT READY`.
- Supabase project public signup: `DISABLED`; direct anon signup: `DENIED`.
- Owner/admin provisioning remains on the Auth Admin API and passed with signup disabled.
- P0 security closure tests: `81/81 PASS`; production build: `PASS`.
- Local Cloudflare Quick Tunnel client and residual process/service/config: `REMOVED / NONE`.

---

## 1. Released baseline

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

## 3. Release rule

The only active implementation plan is **V2.2.5 Team Onboarding UX**.

Until a new Active Plan is explicitly approved:

- do not start V2.3;
- do not redesign Today, Projects, Review, AI or Settings;
- do not add new product features;
- do not create a new migration unless a real P0/P1 requires it;
- do not reseed or delete the existing six Demo accounts;
- preserve the current Demo Workspace and acceptance evidence.

Only the onboarding scope in `V2.2.5.md` may change before review.

---

## 4. Acceptance conclusion

On `2026-08-12`, the user independently reviewed the GitHub branch/commit chain, Migration 010 security model, authenticated SQL smoke coverage and recorded C–H multiplayer evidence, then formally accepted V2.2.4.

Accepted result:

- V2.2.4: `PASS`;
- multiplayer collaboration foundation: `RELEASED / ACCEPTED`;
- unresolved P0: `0`;
- unresolved P1: `0`;
- V2.3: `MAY BE PLANNED`, not automatically implemented.

---

## 5. Next version gate

V2.3 planning may begin. Implementation requires a new explicit Active Plan.

If a later production/manual test finds a P0 or P1 in the released multiplayer layer, create a narrowly scoped V2.2.5 hotfix plan from factual reproduction evidence.

---

## 6. Product boundary

OPC remains an AI Work OS for employee work and team collaboration. It is not CRM, customer/student data management, attendance tracking, generic OA or employee surveillance.

North star:

> Employees know what to do today; collaborators know what needs them; managers know where intervention is needed; AI learns from real work evidence without silently changing real work state.
