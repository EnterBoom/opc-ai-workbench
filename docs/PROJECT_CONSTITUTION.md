# Project Constitution

Status: `ACTIVE`

Authority: `PROJECT-WIDE`

Scope: `ALL FUTURE CHANGES`

This document is the highest-level persistent constraint for this repository. It governs every future product, code, UI, architecture, database, permission, integration, AI, infrastructure, test, migration, deployment and cleanup change.

Repository constraint order:

1. `docs/PROJECT_CONSTITUTION.md`
2. `docs/PROJECT_CONTEXT.md`
3. `docs/DECISIONS.md`
4. `docs/CURRENT_STATE.md`
5. `docs/ROADMAP.md`
6. Current Active Exec Plan / Phase Contract
7. `docs/CODEX_RESULT.md`

A lower-level document may add constraints, but may not silently contradict a higher-level document. If a request conflicts with this Constitution, do not implement it silently: identify the conflict, preserve current product semantics, require an explicit product-level decision, and update the Constitution before code if the long-term direction is intentionally changed.

## A. Mission

This project is an AI Work OS for small knowledge-work teams.

Its core value is to:

- let employees know what they should do now;
- let teams know who is responsible, who is collaborating and who is waiting on whom;
- let managers know where intervention is needed;
- turn real work into results, evidence, review and knowledge;
- let AI assist people using real work data without replacing business facts.

Every material change must explain how it serves this mission.

## B. Core Work Loop

The durable core loop is:

> Work Input → Today / Plan → Task → Project / Collaboration → Execution → Result / Evidence → Review → Knowledge → Next Work

Every new capability must identify where it belongs in this loop. If it cannot, it does not enter the core product by default.

## C. Product Boundary

By default, this project is not a CRM, customer database, student system, ERP, finance system, attendance system, payroll system, traditional OA, generic HR SaaS, BI platform, generic low-code platform or AI-tool directory.

Specialized domain systems should normally connect through:

> Work OS → Project / Tool / Integration → External Domain System

Do not place an entire specialized system inside the Work OS core merely because one business scenario needs it.

## D. Product Expansion Gate

Before adding a top-level navigation item, top-level module, core business object, role, permission system, state model, core database table, workflow or external system, explicitly answer:

1. What core problem does it solve?
2. Why can existing objects not carry it?
3. Can it be a Project subsystem?
4. Can it be a Tool / Integration?
5. Who will use it long term?
6. What cognitive and maintenance cost does it add?
7. What is lost if it is not built?

Insufficient evidence means `HOLD`.

## E. Preserve Business Semantics

Do not change business meaning for UI consistency, code reuse or technical convenience.

Permanently preserve:

- assignee ≠ collaborator;
- collaborator ≠ waiting_on;
- planned_date ≠ due_date;
- Task completion ≠ Work Result;
- AI recommendation ≠ confirmed fact;
- Shared UI Pattern ≠ Shared Business Capability.

## F. Single Source of Truth

Every business fact must have a clear source of truth. Avoid permanent dual Task state, dual Project semantics, dual permission logic, dual notification state or duplicate data copies.

If a migration temporarily requires two tracks, record:

- `WHY`;
- `OWNER`;
- `REMOVAL CONDITION`.

Temporary must not become permanent.

## G. AI Authority

AI follows:

> observe → explain → recommend

Information authority is:

> Observed Evidence > Confirmed / Submitted Record > Derived Summary > AI Recommendation

AI must not silently change Task state, change Project conclusions, generate formal performance judgments, modify confirmed knowledge or pretend an external operation succeeded.

`draft`, `suggestion`, `executed` and `failed` must remain distinguishable.

## H. Security and Permission

Frontend affordance is not final authorization. Real permission must be enforced by Server Action, API and RLS / database policy.

Cross-workspace leakage and personal/private data leakage are release blockers.

Auth or permission changes require dedicated verification and must not be hidden inside a broad visual refactor.

## I. Architecture Evolution

Default evolution model:

> Audit → Bounded Change → Regression → Retire Old Owner

Avoid “Rewrite Everything.” Do not create a new God Component, but do not manufacture many meaningless small components merely to reduce file length.

Create a shared abstraction only after at least two real, stable consumers exist. Do not create Generic CRUD, Universal Drawer, Universal Card, Universal Entity, Generic Workspace or Global Store without evidence.

## J. State and Web Platform

Prefer URL state, server state, Server Actions, semantic HTML, native dialog, `details` / `summary`, `form` and `Link`.

Add Context, global store, duplicated client state or custom router/modal/accordion behavior cautiously. Do not replace browser-native capability for technical novelty.

## K. CSS and Visual Ownership

Every stable surface must have a clear CSS owner.

Migration standard:

> Identify Current Owner → Create New Owner → Verify → Retire Replaced Owner

Do not permanently stack Legacy + New CSS + Override + Hotfix + Final Fix. New CSS must have a clear semantic root. Avoid bare global selectors, specificity wars, unnecessary `!important` and route-magic selectors. Prefer semantic design tokens.

## L. Visual Principle

The product visual direction is `Precision Work OS`:

- clear;
- professional;
- restrained;
- operational;
- dense but readable;
- quiet premium.

Avoid Card Soup, Pill Soup, AI purple, glow, glass, neon, excessive gradients, excessive shadows and landing-page presentation.

A Design System unifies language; it does not turn every business object into the same Card. Task, Project, Risk, Decision, Knowledge, Run, Review, Tool and AI Evidence must keep correct business distinctions.

## M. Integration Boundary

Feishu, AI providers, Sales Assistant, NAS, Alibaba and third-party services are Integrations.

Prefer:

> Stable Internal Contract → Adapter / Integration → External Provider

External provider structures must not unnecessarily invade the core business model. External failure must not be presented as success.

## N. Data / Migration / Infrastructure

Database schema changes use new migrations; do not rewrite historical migrations. Consider data impact, backward compatibility and rollback / recovery.

GitHub is the source of truth for production source. A production server must not retain the only copy of an uncommitted patch.

UI redesign, database migration, Auth migration and Alibaba/NAS migration should normally be phased rather than changing several high-risk variables at once.

## O. Regression Quality

Run Unit, Build, Browser, Visual and Runtime verification in proportion to change risk. Do not casually weaken an existing regression suite.

Do not force a green result using blanket retry, arbitrary sleep, console suppression, pageerror suppression, assertion deletion or bulk snapshot updates.

Snapshot changes must be classified as `INTENTIONAL` or `UNEXPECTED`. Only approved intentional targets may be updated.

## P. Documentation as Project Memory

GitHub documentation is durable project memory. When code reality changes, update `PROJECT_CONTEXT`, `CURRENT_STATE`, `ROADMAP`, `DECISIONS` and the relevant active plan / audit as applicable.

Do not leave stale documents to mislead future agents. Put major long-term decisions in `docs/DECISIONS.md`.

## Q. Change Gate

Before any non-trivial change, explicitly state:

- `GOAL`;
- `SCOPE`;
- `NON-GOALS`;
- `PRODUCT EXPANSION`;
- `DATA IMPACT`;
- `PERMISSION IMPACT`;
- `REGRESSION RISK`;
- `LEGACY IMPACT`.

## R. Closure Gate

Before closing a phase, answer:

1. Was the goal completed?
2. Was there scope creep?
3. Were any unapproved business semantics changed?
4. Was a new/old dual implementation left behind?
5. Which legacy was removed?
6. Which legacy remains, and why?
7. Was new technical debt created?
8. Did regression pass?
9. Can the phase actually close?

## S. Cleanup Is Part of Delivery

After a material migration, cleanup is not optional. Audit dead CSS, dead code, duplicate owners, unused imports, obsolete components, stale snapshots, temporary adapters and stale docs.

Historical implementations may be classified as `KEEP`, `MERGE`, `DEPRECATE` or `DELETE`. “It was already written” is not a reason to retain it forever.

## T. Simplicity Rule

Successful evolution should reduce duplicate logic, duplicate CSS, temporary compatibility, visual inconsistency and unclear ownership.

If capability remains similar while the repository becomes materially more complex, the change is not truly complete.

## U. Default Decision Rule

- Add more vs converge the existing system: default to converge.
- Keep old and new forever vs delete the old implementation after verification: default to delete the old implementation.
- Broad technical rewrite vs bounded explicit change: default to bounded change.
- Change business semantics for visual consistency vs preserve business semantics and unify presentation only: preserve business semantics.

## V. Release Principle

“Production Ready” is not equivalent to green tests. At minimum it requires:

- stable product scope;
- verified core workflow;
- verified permission isolation;
- understood data integrity;
- green regression;
- no known release blocker;
- understood migration state;
- understood rollback.

The goal is not the most code. It is to express the product with less, clearer and more stable code and documentation.
