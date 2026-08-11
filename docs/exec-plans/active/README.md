# Active Execution Plan

Only one product execution plan should be active at a time.

## Current active plan

**NONE — multiplayer collaboration layer is frozen for manual user acceptance.**

Codex must not start implementation work while this file says `NONE`.

Do not execute V2.3 or any future roadmap item until manual acceptance is complete and a new Active Plan is explicitly created.

## Completed / historical plans

- `V2.2.md` — Collaboration Loop & Product Consolidation (`IMPLEMENTED; engineering acceptance passed`)
- `V2.2.1-cloud-acceptance.md` — Real Cloud Multiplayer Acceptance (`FOUND administration gap`)
- `V2.2.2.md` — Account and Team Administration Closure (`IMPLEMENTED; account/team scope accepted`)
- `V2.2.3.md` — Multiplayer Privacy Closure & Full Acceptance (`PRIVACY PASS; notification/outbox P0 discovered`)
- `V2.2.4.md` — Notification RLS Closure & Full Multiplayer Re-Acceptance (`PASS; multiplayer collaboration layer frozen`)

Current status and the manual acceptance gate are defined in:

`docs/CURRENT_STATE.md`

If manual testing finds a P0 or P1, create a narrowly scoped V2.2.5 Active Plan from factual reproduction evidence.

If manual testing finishes with P0 = 0 and P1 = 0, V2.3 may be planned, but it must not be implemented until this file explicitly points to a V2.3 Active Plan.
