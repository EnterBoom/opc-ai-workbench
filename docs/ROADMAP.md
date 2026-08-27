# OPC Roadmap

This roadmap is the product sequence, not a list of ideas. Codex must implement only the currently active plan unless explicitly asked otherwise.

## Governance

All roadmap execution is governed by `docs/PROJECT_CONSTITUTION.md`.

The roadmap defines sequence. It does not override project-wide product boundaries.

## Current engineering program

Phase 5 Visual / Interaction Migration is an engineering consolidation program, not a new product-version expansion.

Current status:

- Phase 5.4A secondary team views audit: `COMPLETE`;
- Phase 5.4B Review: `COMPLETE / PASS`;
- Phase 5.4C secondary views: `COMPLETE / PASS`;
- Phase 5.4: `CLOSED`; no Phase 5.4D;
- Phase 5.5A Personal parity contract: `COMPLETE / PASS`;
- Phase 5.5B Personal Shell + Today: `COMPLETE / PASS`;
- Phase 5.5C Personal Projects + Task: `COMPLETE / PASS`;
- Phase 5.5D Personal Knowledge + secondary views: `COMPLETE / PASS`;
- Phase 5.5E Personal ownership closure: `COMPLETE / PASS`;
- Phase 5.5: `CLOSED`; Personal Workspace V5 has one owner per surface, no harmful dual presentation owner and no temporary product layer;
- next: separately approved Phase 5.6 Settings / Management / Login; `READY / NOT STARTED`.

Phase 5 must close through legacy retirement, dead-code cleanup and ownership closure. It must not permanently add another presentation layer.

---

## V1 — Personal OPC foundation

Historical foundation:

- local-first personal workbench;
- projects and structured tasks;
- task metrics / checklist / scheduling / dependencies;
- Codex candidate artifact execution;
- project retrospective;
- knowledge intake / distillation / human confirmation;
- Feishu and team backend scaffolding.

Important legacy principle preserved into later versions:

> AI output is candidate work until a human accepts it.

---

## V2-R1 — Real work data foundation

Goal: make the system capable of recording real employee work rather than only project tasks.

Delivered direction:

- project_id can be nullable;
- work_type = project / routine / adhoc;
- work_events append-only history;
- work_results;
- department / manager / position foundation;
- project_members;
- personal/team domain normalization improvement.

---

## V2-R2 — Employee Today rebuild

Goal: an employee should understand today's work in seconds.

Delivered direction:

- AI tip;
- Top 3;
- planned Today work;
- waiting / blockers;
- due / overdue;
- quick capture;
- completed work / results.

Important rule:

> Today is planned work for today plus urgent/exception views; it is not all unfinished work.

---

## V2-R3 — Project collaboration

Goal: projects become readable collaboration objects rather than task containers.

Delivered direction:

- project members;
- milestones;
- current stage;
- risks;
- decisions;
- project-level collaboration summary.

---

## V2-R4 — Review and management decision board

Goal:

- employees can review real work evidence;
- managers see intervention needs rather than only task counts.

Delivered direction:

- daily review;
- weekly review;
- management attention list;
- project health;
- team scope;
- repeated blocker visibility.

---

## V2-R5 — AI Coach initial foundation

Goal: establish a read-only insight layer over work data.

Delivered direction:

- employee insight generator;
- manager insight generator;
- read-only recommendations;
- evidence references.

Current limitation:

The initial implementation is primarily deterministic / rule-based and is not yet the final AI Work Coach product.

---

# V2.1 — Today & Collaboration Hotfix

Goal: connect the V2 data model to visible product behavior.

Implemented:

- Today quick-add stays in Today;
- planned date used in Today;
- task creator / assignee / collaborator / waiting-on display;
- department / manager / position surfaced;
- organization configuration entry;
- task collaborators table;
- project collaboration summary;
- collaboration-related event foundation.

Result:

V2.1 made collaboration visible, but did not yet make collaboration a full workflow for the other person.

---

# V2.2 — Collaboration Loop & Product Consolidation

**STATUS: RELEASED / ACCEPTED**

Primary goal:

> A 的动作真正变成 B 的工作。

Required outcomes:

1. Project-created tasks do not automatically enter Today.
2. Employee Today distinguishes:
   - 我主责;
   - 我协作;
   - 等我处理;
   - 我等待别人.
3. Collaborators can be added and completely removed.
4. Collaboration work events correctly support insert/update/delete.
5. Collaborator / waiting-on changes notify the affected user.
6. Manager AI receives raw normalized state.
7. Team date semantics use one Asia/Shanghai helper.
8. Cross-workspace data isolation is hardened.
9. Full organization administration is removed from the daily execution surface.
10. Team navigation begins consolidating toward Today / Projects / Review / AI without deleting underlying capabilities.

Historical engineering plan:

`docs/exec-plans/active/V2.2.md`

V2.2.4 was accepted on `2026-08-12`. V2.3 planning may begin, but implementation still requires a new explicit Active Plan.

---

# V2.3 — AI Work Coach

**STATUS: PLANNED — DO NOT IMPLEMENT YET**

Goal: move from rule-based tips to evidence-backed work coaching using real work-event time series and results.

Employee AI directions:

- today's priority recommendation;
- work that is waiting on the user;
- work the user is waiting for;
- delay-pattern analysis;
- context-switching analysis;
- recurring blockers;
- weekly work review draft;
- one concrete efficiency recommendation at a time.

Manager AI directions:

- which project requires intervention;
- who is blocking whom;
- cross-department wait bottlenecks;
- projects slowing down;
- abnormal workload;
- recurring collaboration friction;
- long-wait handoffs.

Important requirement:

AI insight must point back to evidence: work event, task, result, project or risk.

Do not allow AI to directly write formal performance conclusions.

---

# V3 — Productization / modular team system

**STATUS: FUTURE**

Goal: make OPC reusable for different departments and small organizations without hardcoding a single company's role structure.

Possible directions only after V2.3 validation:

- modular department templates;
- reusable workflow packs;
- knowledge-context packs;
- team onboarding templates;
- role-specific work views;
- deployment / setup productization;
- reusable system templates for commercialization.

Do not implement V3 modules merely because they appear here. They require a future active plan.

---

## Release principle

Every release should improve the product in this order:

1. data truth;
2. workflow closure;
3. employee usability;
4. manager decision quality;
5. AI intelligence;
6. breadth / configurability.

Do not reverse this order by adding more modules while core collaboration remains incomplete.
