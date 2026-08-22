# OPC Today UI & Semantic Work Loop

Status: `DEPLOYED / P1 ACCEPTANCE OPEN`

Production release: `7be3eaa`

Migration 018: `APPLIED`; remote history `001-018`.

Automated verification: `112/112 PASS`; local and production builds `PASS`.

Open acceptance: authenticated three-viewport automation, a real employee /
direct-manager edit round trip, and a real business-Boss round trip. Production
currently has no active Boss account, and no existing role was changed to
manufacture evidence.

## Goal

Deliver the approved compact My Work layout and replace line-based daily-plan
task creation with one shared, confirmation-gated semantic flow for web and
Feishu.

## Required outcomes

- My Work uses compact task rows, a closed collaborator picker, one task map,
  and a URL-addressable task edit drawer.
- Task detail edits follow the employee/direct-manager/project-owner/business-
  Boss scope, sync the current daily plan, and preserve the previous version.
- AI may propose semantic plan items, but deterministic validation and explicit
  confirmation protect all new or ambiguous writes.
- Web and Feishu share the same report state, candidates, idempotency and
  confirmation boundary.
- Migration 018 is additive and keeps previous application releases readable.
- Existing history is preserved; malformed tasks are not bulk-deleted.

## Verification

- All existing and new tests pass, then production build passes.
- `1440x900`, `1024x768` and `390x844` have no horizontal overflow and retain
  the primary actions.
- Migration 018 is applied and verified with real authenticated roles.
- Production web, Worker, HTTPS, shared report state and duplicate protection
  pass before this plan is archived.

## Stop conditions

Stop and roll back the application for cross-Workspace leakage, unauthorized
task edits, task writes before confirmation, duplicate task creation, login or
HTTPS failure, or duplicate Worker processing.
