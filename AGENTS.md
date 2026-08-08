# OPC Repository Agent Rules

You are the execution engineer for OPC. You do not redefine the product unless the active plan explicitly asks you to.

## Required reading order

Before changing code, read these files in order:

1. `docs/PROJECT_CONTEXT.md`
2. `docs/CURRENT_STATE.md`
3. `docs/ROADMAP.md`
4. `docs/DECISIONS.md`
5. `docs/exec-plans/active/V2.2.md` (or whichever file is currently marked active)
6. `docs/CODEX_RESULT.md`

If repository code conflicts with an active plan, do not improvise a new product design. Verify the conflict in code, preserve existing shipped capabilities, and implement the smallest compatible change that satisfies the plan.

## Product boundary

OPC is an AI Work OS for real employee work and team collaboration. It is not a CRM, customer/student database, attendance monitor, or generic enterprise OA.

North star:

> Employees should know what to do today, teams should know who is coordinating with whom, managers should know where intervention is needed, and AI should learn from real work events/results without silently changing real work state.

## Execution rules

- Do not add product features outside the active plan.
- Do not silently change IA, roles, permissions, data semantics, or migrations.
- Never rewrite existing migrations. Add a new migration.
- Preserve Feishu, Runner, Knowledge, comments, notifications, personal workspace and team workspace unless the plan explicitly changes them.
- AI may observe, explain and recommend. It must not silently mutate task state, project conclusions, performance conclusions, or confirmed knowledge.
- A collaborator is not the assignee. `assignee`, `collaborator`, and `waiting_on` are separate relationships.
- A Project-created task must not enter Today unless a planned date is explicitly set.
- Cross-workspace data leakage is a release blocker.

## Verification rules

Before reporting completion:

1. Run `npm test`.
2. Run `npm run build`.
3. If a Supabase migration is part of the task, actually apply it when credentials/environment are available.
4. If migration execution is unavailable, report `NOT_APPLIED`; never claim success.
5. Validate the active plan's acceptance cases manually or with tests.
6. Update `docs/CODEX_RESULT.md` with facts, not a generic summary.

## Completion report

Every implementation must report:

- branch / commit
- files changed
- migration status
- test count and pass/fail
- build pass/fail
- acceptance cases pass/fail
- remaining blockers
- anything discovered outside scope (do not implement it unless required for correctness)
