# OPC Current State

Last reviewed against repository `main` after commit:

`41bea54d260333ae5916b8b9362f9c5a08760fd1`  
`feat(v2.1): Today quick-add with planned_date, collaboration chain, org relations`

Current product stage: **V2.1 implemented; V2.2 active.**

---

## 1. What is already materially implemented

### Work data foundation

- tasks can exist without a Project;
- `work_type` supports project / routine / adhoc;
- `planned_date` exists;
- append-only `work_events` exists;
- `work_results` exists;
- minimal organization fields exist;
- project members, milestones, risks and decisions exist.

### Today

Team Today now contains:

- AI suggestion;
- Top 3;
- quick-add to Today;
- planned Today items;
- waiting / blockers;
- due / overdue;
- today's work results;
- organization/collaboration information.

`tasksPlannedForMember()` filters by `plannedDate`, so Today is no longer merely all unfinished tasks.

### Task collaboration display

Task cards now show:

- source / creator;
- assignee;
- collaborators;
- waiting-on user;
- project / daily-work ownership.

### Organization foundation

The snapshot now carries:

- `departmentId`;
- `managerId`;
- `positionTitle`;
- departments;
- project members;
- task collaborators.

Owner/admin can configure member organization information.

### Project collaboration

Projects now expose:

- owner;
- project members;
- current stage;
- next milestone;
- milestones;
- open risks;
- decisions;
- collaboration / waiting summary.

### Review and AI foundation

- daily review exists;
- weekly review exists;
- employee insight generator exists;
- manager insight generator exists;
- AI remains read-only and does not silently mutate real work state.

---

## 2. Confirmed V2.2 gaps / bugs

These are the active problems. Do not reinterpret them as optional ideas.

### P0 — Project-created tasks can pollute Today

`createTeamTaskAction()` currently defaults missing `plannedDate` to today.

That means tasks created from Projects may receive today's `planned_date` even when the user never planned them for today.

Required semantics:

- Today quick-add → today;
- explicit planned date → explicit date;
- Projects task without planned date → null.

### P0 — Collaborator is visible but not in collaborator's work flow

`tasksForMember()` still primarily represents assignee ownership.

A user listed in `task_collaborators` does not automatically get a distinct "我协作" work pool.

### P0 — waiting_on is visible but not in the waiting user's work flow

A task with `waitingOnUserId === currentUser` must appear in a distinct "等我处理" pool.

This is more urgent than a generic collaborator relationship.

### P0 — collaborators cannot be completely cleared

`updateTeamTaskAction()` only calls collaborator replacement when the submitted collaborator list is non-empty.

An empty list must mean "remove all collaborators".

### P0 — migration 008 trigger uses NEW/OLD unsafely

The task collaboration event trigger handles INSERT/UPDATE/DELETE in one function but reads transition records in ways that are unsafe for some operations.

Migration 009 must replace the function and branch explicitly on `TG_OP`.

Do not edit migration 008.

### P0 — collaboration does not notify the other person

Assignment, mentions, Codex status and due notifications exist, but collaboration-specific notifications are missing.

Required notifications:

- collaborator added;
- task waiting on you.

Reuse the existing notifications → outbox → Feishu delivery path.

### P0 — Management AI receives the wrong object

Current management UI calls the manager insight builder with the processed dashboard object.

The insight builder needs normalized raw state containing tasks, projects, events, results and members.

Required flow:

`state -> buildManagementDashboard(state)`

and separately:

`state -> buildManagerInsights(state)`

### P1 — cross-workspace snapshot safety should be hardened

Project-scoped / result data must be normalized only into the requested workspace. RLS is not sufficient if a user belongs to multiple workspaces and a query can return rows from more than one allowed workspace.

### P1 — date semantics are inconsistent

Today / actions / Review / AI currently use different date calculations.

The team product should use one workspace-local date helper. Current default is Asia/Shanghai unless a future plan adds configurable workspace timezone.

### P1 — organization administration is too prominent in Today

Employee Today should show only the employee's relevant organizational context and collaboration counts.

Full department/member administration belongs in a management / organization configuration location, not the daily execution surface.

### P1 — team top-level navigation still exposes historical personal-workbench modules

The team experience should converge toward:

- Today;
- Projects;
- Review;
- AI.

Do not delete Knowledge, Runs or Content capabilities. Re-home them or preserve routes as specified by the active plan.

---

## 3. Current implementation assessment

Approximate product readiness before V2.2:

| Area | State |
|---|---|
| WorkEvent / WorkResult foundation | strong enough to continue |
| non-project daily work | implemented |
| Today structure | mostly implemented |
| organization data | implemented but UI placement needs refinement |
| task collaboration display | implemented |
| collaboration workflow | incomplete |
| project collaboration | usable initial version |
| Review | usable initial version |
| employee AI | rule-based initial version |
| manager AI | currently affected by incorrect input wiring |
| team information architecture | still contains personal-product residue |

---

## 4. Active objective

**V2.2 = Collaboration Loop & Product Consolidation**

Definition of done:

> A change made by person A can become actionable work for person B, while Today remains clean and evidence stays traceable.

Do not start V2.3 AI Work Coach until V2.2 P0 acceptance cases pass.
