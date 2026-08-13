# OPC Current State

Current stable branch: `main`

## Release status

- V2.2.4 Multiplayer Collaboration: `ACCEPTED / FROZEN`.
- V2.2.5 Team Onboarding UX: `ACCEPTED / RELEASE CANDIDATE`.
- Company test deployment: `NEXT — DOMESTIC CLOUD SERVER`.
- V2.3 AI Work Coach: `NOT_STARTED`.
- Current Active Plan: `NONE — awaiting domestic cloud deployment / manual company acceptance`.

V2.2.5 includes the dedicated Team Members page, server-only employee
provisioning, one-time temporary password handoff, forced first password
change, existing-account attachment, and self-signup closure. The reusable
same-origin guard is preserved for a future HTTPS + Nginx deployment; the
temporary Quick Tunnel runtime tooling has been removed.

## Verified release candidate

- Supabase public signup: `DISABLED`; direct anonymous signup: `DENIED`.
- Provisioning Auth path: server-only `POST /auth/v1/admin/users`.
- Temporary login, first password change, new-password relogin: `PASS`.
- Existing-account attach: `PASS`.
- Normal-member forged provision/role/org/remove: `403 PASS`.
- Owner protection, Workspace isolation and member-directory privacy: `PASS`.
- Existing Demo users: `6/6 LOGIN PASS`; no reseed or broad cleanup.
- V2.2.4 collaboration and notification security regression: `PASS`.
- `npm test`: `82/82 PASS`; `npm run build`: `PASS`.
- Migration: `NONE`; migrations 001–010 changed: `NO`.
- Unresolved P0: `0`; unresolved P1: `0`.

## Release rule

Do not start V2.3 automatically. The next work item is a separate domestic
cloud deployment/manual company-acceptance plan. Preserve the accepted Task,
Project, Collaborator, Waiting_on, WorkEvent, WorkResult, Review, Management,
Notification and Notification Outbox behavior.

OPC remains an AI Work OS for employee work and team collaboration. It is not
CRM, attendance tracking, generic OA or employee surveillance.
