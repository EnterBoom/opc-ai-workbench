# OPC Cloud Multiplayer Acceptance Result

## Run

- Version: `V2.2.2 Account and Team Administration Closure`
- Branch: `codex/v2.2.2-account-workspace-admin`
- Demo run ID: `20260808060732`
- Demo workspace ID: `520d345c-73d9-44b3-8649-b760cb904333`
- Date: `2026-08-08`

## Environment

- Application: `http://127.0.0.1:3002`
- Supabase project: `vijucpzkomybahtpeadw.supabase.co`
- Sessions: independent owner/member HTTP cookie jars plus an in-app browser owner session.
- Existing six Demo users and all historical Demo data were preserved.

## Summary

- Unresolved P0: `0`
- Resolved P0 during V2.2.2: `2`
- Unresolved P1: `0`
- Resolved P1 during V2.2.2: `1`
- Overall V2.2.2 account/team administration scope: `PASS`
- V2.3: `NOT_STARTED`

## V2.2.2 cases

| Case | Status | Evidence |
|---|---|---|
| Demo owner login | PASS | Independent cloud auth session entered the application. |
| Demo member login | PASS | Independent cloud auth session entered the application. |
| Personal + shared workspace visibility | PASS | Both accounts receive one personal workspace and one correctly scoped Demo Workspace row. |
| Owner organization view | PASS | Six members and five departments visible with correct roles and reporting lines. |
| Member self context | PASS | Content member sees only own organization administration card. |
| Member admin rejection | PASS | Forged role mutation returned HTTP 403. |
| Owner account/member management UI | PASS | Provision, role, organization and remove-membership controls are present. |
| Owner protection | PASS | No demotion or remove controls; organization control remains available to owner. |
| Cross-session refresh/role consistency | PASS | Owner and member snapshots returned their own roles after sequential requests. |
| Vanya / Demo isolation | PASS | Vanya owner is not a Demo member; no membership was added. |
| Responsive browser check | PASS | 1005×912 has no horizontal overflow and no console issue. |

## Resolved failures

### P0 — workspace role query was not scoped to the current user

`listTeamWorkspaces` previously returned every visible membership row in a shared workspace, which duplicated the workspace and could assign another member's role to the current session. The query now includes `user_id = auth user id` and has a regression test.

### P0 — snapshot cache could collide across accounts

The cache key previously used only the first 16 JWT characters. Different users commonly share that prefix, so an owner snapshot could be reused for a member. The key now uses a SHA-256 fingerprint of the complete token and has a cross-session regression test.

### P1 — account and workspace administration was missing

`/settings/integrations` now includes current account, account switching, accessible workspaces, team creation, member provisioning/binding, role, department, position, manager and remove-membership controls. Normal members are read-only and server-rejected.

## Historical V2.2.1 protocol status

The original A–H protocol includes collaboration mutation, notification and result cases that were not all rerun in this V2.2.2 cycle. This result proves the account/team-administration repair requested by the current Active Plan; it does not claim unexecuted historical cases as PASS.

## Decision

`V2.2.2 ACCOUNT/TEAM ADMINISTRATION PASS`

Do not start V2.3 until the user chooses the next Active Plan.
