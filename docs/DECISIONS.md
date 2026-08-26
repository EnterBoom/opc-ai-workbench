# OPC Decisions

This file records stable product/engineering decisions so later Codex sessions do not reopen settled questions without evidence.

---

## D-001 — OPC is not a generic project-management system

Decision:

OPC is an AI Work OS centered on employee daily work, collaboration, results, review and AI assistance.

Implication:

Do not optimize for feature parity with Jira, Notion, CRM, OA or HR suites unless a future active plan explicitly requires a capability for OPC's north star.

---

## D-002 — Today is the primary employee entry point

Decision:

Employee experience starts from Today, not Projects.

Today should answer what the user should do, help with, unblock, and complete today.

Implication:

Full organization administration, all-team planning boards and unrelated back-office controls do not belong in the main Today flow.

---

## D-003 — Project is optional for real work

Decision:

Not every employee work item belongs to a Project.

Supported work types:

- project;
- routine;
- adhoc.

Implication:

Do not restore mandatory project_id semantics.

---

## D-004 — Planned date and due date are different

Decision:

- `planned_date` answers: when do I intend to work on this?
- `end_date` / due date answers: when must it be finished?

Implication:

Creating a Project task must not automatically assign today's planned date.

---

## D-005 — Assignee, collaborator and waiting-on are distinct

Decision:

- assignee owns the outcome;
- collaborator participates;
- waiting-on is the person currently needed for the next progress step.

Implication:

Do not model all three as assignees. Do not merge their UI or notification semantics.

---

## D-006 — Collaboration must affect both sides

Decision:

Displaying "协作：B" on A's task card is insufficient.

If B is a collaborator or the task is waiting on B, B must have a corresponding work surface / notification.

Product principle:

> A 的动作必须真正变成 B 的工作。

---

## D-007 — Work events are append-only evidence

Decision:

Work history is an event stream, not only the latest task snapshot.

Implication:

- do not allow normal update/delete of historical work events;
- add new event types when a new collaboration transition matters;
- AI and Review should prefer event evidence over guessing from current state.

---

## D-008 — Work result is separate from task completion

Decision:

A task being marked done is not the same as recording the result produced.

Implication:

Keep `work_results` as explicit result evidence used by Review and AI.

---

## D-009 — AI is advisory, not authoritative

Decision:

AI follows observe → explain → recommend.

AI does not silently change:

- task state;
- project conclusion;
- formal knowledge;
- employee performance conclusion.

Implication:

Preserve human confirmation boundaries.

---

## D-010 — Management is a decision board, not employee surveillance

Decision:

Manager view should surface intervention needs, project health, bottlenecks and evidence-backed trends.

Do not build:

- online-time monitoring;
- AI-call ranking;
- busywork ranking;
- private conversation visibility;
- automatic employee scoring.

---

## D-011 — Feishu is an interface, not a second source of truth

Decision:

Feishu can receive notifications and lightweight commands, but OPC/Supabase remains the shared work source of truth.

Implication:

New collaboration notification types must reuse the existing notification/outbox delivery path.

---

## D-012 — Knowledge is important but secondary in team IA

Decision:

Knowledge remains part of the system and should support AI/context, but it is not the employee's primary daily module.

Implication:

Do not delete knowledge capabilities; re-home them when consolidating team navigation.

---

## D-013 — Personal and team work must converge on shared semantics

Decision:

The repository historically contains a mature personal workbench and a later team workbench. This should not become permanent semantic duplication.

Implication:

Future refactors should reduce duplicated Task/Project meaning while preserving existing shipped behavior.

---

## D-014 — New schema changes use new migrations

Decision:

Never rewrite historical migrations in normal product iteration.

Implication:

V2.2 fixes to migration 008 must be shipped as migration 009.

---

## D-015 — Cross-workspace leakage is a release blocker

Decision:

A user may belong to multiple workspaces. Data visible in one workspace must not include rows from another workspace merely because RLS permits both.

Implication:

Queries and normalization must be scoped to the requested workspace, not only rely on membership-based RLS.

---

## D-016 — Team date semantics default to Asia/Shanghai

Decision:

Until workspace-configurable timezone is deliberately introduced, shared team Today/Review/AI date calculations use Asia/Shanghai consistently.

Implication:

Do not mix UTC getters, server-local date, browser-local date and hardcoded team date calculations.

---

## D-017 — Codex is the execution engineer

Decision:

Codex should not independently redesign the product.

It must:

- read repository context first;
- follow the active plan;
- implement the smallest compatible change;
- test and build;
- record execution facts in `docs/CODEX_RESULT.md`.

If code and active plan conflict, Codex reports the conflict and preserves shipped capabilities rather than inventing a new direction.

---

## D-018 — Product discussion lives outside the execution loop

Decision:

Product direction is decided before Codex execution and persisted into repository documentation.

Working model:

- user: business direction / final decision;
- ChatGPT: product manager / system architect / reviewer;
- GitHub: source of truth and durable project memory;
- Codex: implementation engineer.

This keeps conversation history disposable while project memory stays durable.

---

## D-019 — Project Constitution is the highest persistent constraint

Decision:

`docs/PROJECT_CONSTITUTION.md` is the highest-level persistent repository constraint for all future product and engineering changes.

Implication:

Phase plans, Codex prompts, audits and local optimizations may add constraints, but cannot silently override the Constitution.

If the long-term product direction genuinely changes, first make an explicit product decision and update the Constitution plus related context and decisions; only then change code.
