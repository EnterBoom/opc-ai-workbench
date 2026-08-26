# 珠峰 AI Work OS Project Context

## 1. Product definition

Authority:

Project-wide permanent constraints live in `docs/PROJECT_CONSTITUTION.md`. This document defines the product's durable domain context and current long-term semantics; it does not override the Constitution.

珠峰 AI Work OS（内部兼容名 OPC）是一个面向真实员工工作与团队协作的 **AI Work OS**。

It is not a traditional project-management tool, CRM, OA, attendance system, customer/student database, or employee-surveillance product.

North star:

> 让员工每天知道该做什么，让协作双方知道谁在等谁，让管理者知道哪里需要介入，同时让 AI 持续理解真实工作过程并给出提效建议。

A useful feature should improve at least one of these outcomes:

1. employee execution clarity;
2. real collaboration flow;
3. manager intervention quality;
4. evidence-backed review / learning;
5. AI assistance based on real work data.

If a feature only makes the system look more complete but does not improve one of these outcomes, it is not a priority.

---

## 2. Target organization

Current target is a small company/team of roughly 30 people, including departments such as:

- private-domain operations;
- content operations;
- design;
- delivery;
- other business/functional teams.

The system must support cross-department collaboration without becoming a full HR system.

Minimum organizational model:

- workspace member;
- department;
- position title;
- direct manager;
- project membership;
- task assignee;
- task collaborator;
- task waiting-on user.

Do not build a large role matrix unless a future active plan explicitly requires it.

---

## 3. Core product model

### 3.1 Today

Today is the employee's primary entry point.

It must answer within seconds:

- what should I do today?
- what am I responsible for?
- what is waiting on me?
- what am I helping with?
- what am I waiting for?
- what is overdue / due soon?
- what result did I produce today?

`Today` is **not** a synonym for all unfinished work.

A task belongs to the planned Today pool only when its `planned_date` matches the workspace-local date.

### 3.2 Projects

Projects are the collaboration skeleton, not the only container for work.

Tasks may be:

- `project`;
- `routine`;
- `adhoc`.

A daily or temporary task must be allowed to exist without a Project.

Project detail should help a manager quickly understand:

- goal;
- owner;
- members;
- current stage;
- next milestone;
- risks;
- decisions;
- tasks;
- current collaboration waits;
- result / closeout.

Task count completion must not be treated as equivalent to true project progress.

### 3.3 Work process evidence

The AI must not infer history only from the current task snapshot.

`work_events` is the append-only evidence stream for changes such as:

- task_created;
- status_changed;
- blocker_added / blocker_cleared;
- assignee_changed;
- priority_changed;
- due_date_changed;
- collaborator_added / collaborator_removed;
- waiting_on_changed.

### 3.4 Work result

`work_results` records what the employee actually produced.

It is the common evidence source for:

- Today results;
- daily review;
- weekly review;
- project review;
- AI coaching;
- manager result visibility.

### 3.5 Collaboration semantics

These relationships are different and must never be collapsed:

- **assignee**: the person accountable for the result;
- **collaborator**: a person participating in the work but not owning the result;
- **waiting_on**: the person whose action is currently needed for progress;
- **created_by**: the person who created / handed off the task.

The product principle for collaboration is:

> A 的动作，必须能够真正变成 B 的工作，而不只是变成 A 页面上的一个标签。

---

## 4. Employee vs manager views

### Employee view

Employee-facing information should prioritize:

- own responsibility;
- collaboration requests;
- waiting relationships;
- deadlines;
- results;
- AI recommendations.

Do not put organization administration, full-team Gantt, or surveillance-style statistics in the employee's Today page.

### Manager view

The manager dashboard should prioritize decisions, not raw counts.

Examples:

- items requiring intervention;
- high-risk projects;
- cross-team blockers;
- tasks waiting too long;
- recurring collaboration bottlenecks;
- abnormal workload;
- evidence-backed AI management insights.

Do not implement:

- online-time monitoring;
- AI usage ranking;
- busywork scoring;
- private conversation access;
- automatic performance judgment.

---

## 5. AI boundary

AI follows:

> observe → explain → recommend

AI must not silently change:

- task status;
- project conclusions;
- performance conclusions;
- confirmed knowledge;
- formal management decisions.

Existing human-confirmation boundaries for Codex Runner and knowledge distillation must be preserved.

The desired long-term AI capability is not merely rule-based tips. It should eventually analyze real `work_events` and `work_results` over time to identify:

- priority;
- delay patterns;
- context switching;
- recurring blockers;
- handoff delays;
- workload anomalies;
- project slowdown;
- process bottlenecks.

---

## 6. Integrations and data ownership

### Supabase

Supabase is the collaborative team backend and system of record for shared team work.

Cross-workspace data leakage is a release blocker.

### Feishu

Feishu is a lightweight interaction/notification entry, not a second task database.

It should reuse OPC notifications and work data instead of creating a competing source of truth.

### Codex Runner

Codex produces candidate artifacts. Candidate output is not automatically completed work.

Human acceptance remains required.

### Knowledge

Knowledge remains useful but is a secondary/context layer for the team product, not the employee's daily top-level focus.

---

## 7. Product architecture principle

The system originally grew from a rich personal OPC workbench and later gained a team collaboration layer. Avoid recreating two separate products with duplicated Task/Project semantics.

Future changes should move toward shared domain semantics and shared data truth even when personal/team UI differs.

Preserve shipped functionality while reducing semantic divergence.
