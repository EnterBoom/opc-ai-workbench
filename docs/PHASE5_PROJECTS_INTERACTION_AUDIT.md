# Phase 5.3A — Team Projects + Task Drawer / Dialog Interaction Migration Contract Audit

日期：2026-08-26

Branch：`codex/opc-visual-system-v5`

Base / audit HEAD：`611893e3c44ce2cf1db950d6f3d28885ec09a3ca`

Primary direction：`Precision Work OS`

Scope：`DOCS-ONLY / READ-ONLY AUDIT`

## 1. Verdict

`READY / IMPLEMENTATION SPLIT REQUIRED`

Team Projects 的目标不是更大的 Project Card，而是一个 Project Workspace Canvas。当前最大密度来源不是项目数据量本身，而是一个 Project 同时拥有 outer Card、两组 bordered facts、四个 bordered native details，以及每个 Task 永久展开的编辑表单。

Phase 5.3 应拆为：

1. `5.3B — Projects Workspace Canvas`：只处理 Project identity、facts、controls、task/governance hierarchy、MemberPanel 权重和 Delivery outer bridge。
2. `5.3C — Shared Task Drawer + Team-scoped Dialog Presentation`：机械提取 Today Task Drawer，接入 Projects 已存在的 `task` query，移除 Projects Task 永久编辑态，并补全 overlay runtime / visual protection。

拆分后两个阶段各自仍是 bounded change；不引入 Context、store、generic framework、client tabs 或 Universal Drawer。

## 2. Frozen source baseline

| File | Lines | SHA-256 |
|---|---:|---|
| `components/team-workspace/ProjectsView.js` | 1,226 | `288e9540743cfda27bfaae9a065a53e7aa8e0b21ef66171a7fa8e631f0c296ee` |
| `components/team-workspace/TodayView.js` | 587 | `1485a290318b1e5bb2d5ae499a219566ee39b68f82f9fa047d578d58c8f8acc3` |
| `components/FormDialog.js` | 53 | `7b725398fe0ce95c3ce7e632d20bf5600e0ba8c42096ae172f2bb237ed1e1d1b` |
| `components/team-workspace/CommentThread.js` | 50 | `5c6218838280ce0c257bd0c45ba3d5ee182799c4576e26e10ea47ff76cf0e2f3` |
| `components/team-workspace/MemberCheckboxPicker.js` | 26 | `87b5c1f8f77761357207f1049ef1fd820fd124544a118fcdb91a752288aec349` |
| `app/actions.js` | current source | `1eb313af03adcb6683b5ad3bdbcecaf8591974e69c79d9760767a1e2cc2ae7e3` |
| `lib/backend/supabase.mjs` | current source | `e1627ab4d7180aac1b4fdbfd63a3b130d17aa721fdb810a3caa9983885292448` |
| `lib/backend/delivery.mjs` | current source | `bfd8ee8d91f6bc077401f4ff07181e00d4b5c16ccbbf465fb463f93bde5cd1af` |

Phase 5.3B / 5.3C 必须在实现前重新确认这些 hash，或逐项解释上游变化。不能只比较最终截图。

## 3. Current Projects DOM inventory

```text
ProjectsView
├─ ProjectWorkspaceView
│  ├─ workspace-section
│  │  ├─ workspace-page-heading
│  │  │  └─ FormDialog: 新建团队项目
│  │  ├─ team-project-list: active + waiting
│  │  │  └─ article.card.team-project-card (per Project)
│  │  │     ├─ project header
│  │  │     │  ├─ lifecycle status
│  │  │     │  ├─ scope label
│  │  │     │  ├─ name / goal
│  │  │     │  └─ deadline
│  │  │     ├─ team-project-health
│  │  │     │  └─ stage / next milestone / open risks / members
│  │  │     ├─ project-collaboration-summary
│  │  │     │  └─ owner / members / departments / waiting handoff
│  │  │     ├─ team-project-meta
│  │  │     │  ├─ owner + scope inline form
│  │  │     │  ├─ add member dialog
│  │  │     │  ├─ project CommentThread dialog
│  │  │     │  └─ create task dialog
│  │  │     ├─ details.team-task-details: task list
│  │  │     │  └─ TaskRow × N
│  │  │     │     ├─ status / title / summary / blocker / deadline
│  │  │     │     ├─ source / assignee / collaborators / waiting / project
│  │  │     │     └─ permanent controls
│  │  │     │        ├─ inline update form
│  │  │     │        ├─ result dialog
│  │  │     │        ├─ latest result
│  │  │     │        └─ task CommentThread dialog
│  │  │     ├─ details.team-task-details: milestones
│  │  │     │  ├─ create dialog
│  │  │     │  └─ compact rows + status form
│  │  │     ├─ details.team-task-details: risks
│  │  │     │  ├─ create dialog
│  │  │     │  └─ compact rows + status form
│  │  │     └─ details.team-task-details: decisions
│  │  │        ├─ create dialog
│  │  │        └─ record rows
│  │  ├─ details.team-projects-done: done + archived
│  │  └─ MemberPanel
│  │     └─ first eight members + members/settings link
└─ workspace-section.project-modules-section
   ├─ enabled Project → DeliveryModule
   │  ├─ KPIs
   │  └─ native details: overview / learner / exception / coach tasks /
   │     cohort management / members and groups
   └─ disabled Project + owner/admin → enable-module-card
```

### Current grouping semantics

- Active group：`active` + `waiting`。
- Done group：`done` + `archived`，包在原生 `details.team-projects-done` 中。
- Task section：active Project 默认 open；`project.status === "done"` 时默认 closed。
- Milestone、Risk、Decision：默认 closed，使用原生 `details`。
- Delivery：不在 Project Card 内，而在其后的独立 project subsystem section 中。
- `DashboardPlanningBoard` 与 `buildMonthCalendar` 当前只有 import、没有 render / call；本轮只记录，不删除。

### Query reality

- Search、notification 和 action redirect 已生成 `view=projects&task=<id>#team-task-<id>`。
- `app/page.js` 已把 `params.task` 传给 `TeamWorkspace.focusTaskId`。
- `TeamWorkspace` 当前只把它传给 `TodayView`；`ProjectsView` 不接收，所以 Projects 的 `task` query 当前只是 URL / anchor 线索，不会打开 inspect state。
- `project=<id>` 也没有驱动 Project selection；它只保留 redirect/search context。

## 4. Action and form contract

Projects 本体直接 import 17 个 Server Actions；`CommentThread` 再连接 `addTeamCommentAction`。Projects 内没有 `formAction` override；全部是 `<form action={...}>`。

### Core Project / Task forms

| Consumer / form | Action | Hidden field sequence | Visible field sequence | Submit / redirect contract |
|---|---|---|---|---|
| Page · create Project | `createTeamProjectAction` | `teamWorkspaceId` | `name!`, `goal!`, `ownerId`, `departmentId`, `startDate`, `deadline` | `创建项目` → Projects |
| Project · owner/scope | `updateTeamProjectOwnerAction` | `teamWorkspaceId`, `projectId` | `ownerId`, `departmentId` | `保存` → Projects + `project` query |
| Project · add member | `createTeamProjectMemberAction` | `teamWorkspaceId`, `projectId` | `userId!`, `projectRole=member` | `添加` → Projects + `project` query |
| Project · create Task | `createTeamTaskAction` | `teamWorkspaceId`, `projectId` | `title!`, `summary`, `assigneeId`, `waitingOnUserId`, `startDate`, `endDate` | `创建任务`; no `returnView`, action defaults to Projects; no implicit Today planned date |
| Task · permanent update | `updateTeamTaskAction` | `teamWorkspaceId`, `taskId`, `returnView`, `title`, `summary`, `workType`, `projectId` | `assigneeId`, repeated `collaboratorIds`, `waitingOnUserId`, `priority`, `status`, `blocker` | `保存`; `returnView=projects` by default → task query + anchor |
| Task · result | `submitTeamWorkResultAction` | `teamWorkspaceId`, `taskId`, `returnView` | `summary!`, `issues`, `nextAction` | `提交`; Projects return → task query + anchor |
| Project / Task · comment | `addTeamCommentAction` | `teamWorkspaceId`, `targetType`, `targetId` | `body!` | `发布评论`; always Projects target anchor; no `returnView` |

`!` means current `required` attribute. `MemberCheckboxPicker` keeps `name="collaboratorIds"`; unchecked means an empty repeated field set and must continue to clear all collaborators.

### Governance forms

| Object | Create action / fields | Update action / fields | Stable button text |
|---|---|---|---|
| Milestone | `createTeamMilestoneAction`; hidden `teamWorkspaceId,projectId`; visible `title!,dueDate` | `updateTeamMilestoneStatusAction`; hidden `teamWorkspaceId,milestoneId`; visible `status` | `＋ 里程碑` / `创建` / `更新` |
| Risk | `createTeamRiskAction`; hidden `teamWorkspaceId,projectId`; visible `title!,severity,ownerId` | `updateTeamRiskStatusAction`; hidden `teamWorkspaceId,riskId`; visible `status` | `＋ 风险` / `创建` / `更新` |
| Decision | `createTeamDecisionAction`; hidden `teamWorkspaceId,projectId`; visible `title!,decision!,decidedBy` | none | `＋ 决策` / `记录` |

### Delivery forms

`DeliveryModule.hidden` 向以下每个 dialog form 注入相同的 `teamWorkspaceId, projectId`，不能因为 JSX fragment 不在 form 内联位置而漏算。

| Form | Action | Visible field sequence | Button |
|---|---|---|---|
| Enable module | `enableTeamDeliveryAction` | hidden only: `teamWorkspaceId,projectId` | `启用交付模块` |
| Create cohort | `createDeliveryCohortAction` | `name!`, `preStartDate!`, `offlineStartDate!`, `postStartDate!` | `创建营期` |
| Create exception | `createDeliveryExceptionAction` | `groupId`, `problem!`, `request!` | `提交异常` |
| Create day plan | `createDeliveryDayPlanAction` | `cohortId`, `phase`, `dayNumber!(min=1)`, `sortOrder!(min=1)`, `label!`, `title!`, `coachAction`, `groupAnnouncement`, `dueDate!` | `创建日程` |
| Create group | `createDeliveryGroupAction` | `cohortId`, `name!`, `coachUserId` | `创建小组` |
| Create learner | `createDeliveryLearnerAction` | `groupId`, `name!`, `note` | `添加学员` |

`updateDeliveryProgressAction` 当前不由 `ProjectsView` 消费，不能在 5.3 误称为已迁移或已覆盖。

### Stable IDs / aria

- Project anchor：`team-project-${project.id}`。
- Task anchor：`team-task-${task.id}`。
- Today Drawer：`aria-labelledby="task-drawer-title"`，close links 有 `关闭任务编辑` / `关闭` accessible names。
- FormDialog：native `dialog` + generated `aria-labelledby={useId()}`；close accessible name 为 `关闭${title}`；backdrop click closes；native Escape behavior preserved。
- No Project form currently declares a `formAction` override。

## 5. Real permission contract

不能从 visible button 推断授权。当前真实边界如下：

| Capability | Component surface | Server / RLS truth |
|---|---|---|
| Read Projects / Tasks | Workspace members | Workspace member |
| Create Project | visible to all members | `projects_insert`: Workspace member |
| Update Project owner/scope | visible to all members | `projects_update`: Workspace member |
| Create Task | visible to all members | `tasks_insert`: Workspace member |
| Edit Task | Projects 永久表单对所有 members 可见；Today 由 `canEditTask` gating | assignee OR creator OR business Boss OR assignee direct manager OR Project owner |
| Submit result | visible from Task | Workspace member; result author forced to current user |
| Comment | visible from Project / Task | Workspace member; author forced to current user |
| Add Project member | visible without component gating | RLS owner/admin only |
| Create/update Milestone | visible without component gating | RLS owner/admin only |
| Create/update Risk | visible without component gating | Workspace member |
| Create Decision | visible without component gating | Workspace member |
| Enable Delivery | visible only owner/admin | backend + RLS owner/admin |
| Operate enabled Delivery | `DeliveryModule` renders when module enabled | Project owner OR Workspace owner/admin OR explicit Project member |

There are two existing permission-affordance mismatches: Add Member and Milestone controls can be visible to a normal member although RLS rejects the write. Projects Task editor can also be visible when `update_task_details` rejects that actor. These are existing product/UI debts, not authorization gaps and not Phase 5 permission-change authority.

5.3C may reuse Today's existing `canEditTask` presentation mirror only if the acceptance contract explicitly preserves result/comment access for read-only viewers and demonstrates that server authorization is unchanged. It must not broaden the RPC predicate or infer authority from Workspace role alone.

## 6. Task current density

Deterministic fixture：one active Project, one Project Task, two members, empty milestones/risks/decisions, Delivery disabled. Measurement uses current stable HEAD and real Chromium.

| Metric | 1440×900 | 1024×768 | 390×844 |
|---|---:|---:|---:|
| Full document height | 1,601px | 1,662px | 2,867px |
| Active Project object height | 866px | 934px | 1,801px |
| One TaskRow height | 264px | 314px | 692px |
| Permanently visible Task select/input/textarea | 5 | 5 | 5 |
| Permanent collaborator disclosure | 1 | 1 | 1 |
| Collaborator checkbox controls in form DOM | 2 | 2 | 2 |
| Permanent inline form submit | 1 | 1 | 1 |
| Visible Task actions | 3 | 3 | 3 |

The five visible fields are assignee, waiting-on, priority, status and blocker. The three Task actions are Save, Submit Work Result and Comment. Title, summary, work type and project are read as hidden values in the inline update form, so the Projects editor is not even a complete edit surface; it is a permanently expanded partial editor.

Conclusion：`PERMANENT EDIT STATE = CONFIRMED PRIMARY DENSITY SOURCE`。

On 390, one Task consumes 692px, 82% of the viewport height, before milestones/risks/decisions are opened. This already increases scan cost and is not a merely aesthetic concern.

## 7. Today Drawer vs Projects inline Task

| Capability | Today Task Drawer | Projects inline Task |
|---|---|---|
| Title | visible editable field | visible text + hidden update value |
| Summary | visible editable field | visible text + hidden update value |
| Work type | editable select | hidden update value |
| Project | editable active-project select | hidden update value |
| Assignee | editable | editable |
| Collaborators | collapsed picker | collapsed picker |
| Waiting | editable | editable |
| Priority | editable | editable |
| Status | editable | editable |
| Blocker | editable | editable |
| Result | dialog | dialog + latest result inline |
| Comments | dialog | dialog |
| Permission presentation | `canEditTask`; read-only message if drawer is reached with non-editable task | no component gating; server may reject |
| Server edit permission | `update_task_details` RPC | same RPC |
| returnView | fixed `today` | default / passed `projects` |
| Close behavior | explicit close/backdrop links remove `task` query | none; editor is permanent |
| URL-addressable inspect state | yes: `view=today&task=<id>` | query already exists in links/redirects but no inspect consumer |

### Classification

- Re-style Task row, project facts, native details：`VISUAL ONLY`。
- Replace permanent inline Task editor with query-opened Drawer while preserving all fields/actions/permissions/returnView：`PRESENTATION INTERACTION`。
- Change task model, edit predicate, result permission, comment redirect semantics or project membership semantics：`PRODUCT SEMANTIC CHANGE / OUT OF SCOPE`。
- Add tabs, selected-project routing, new client store or a new Project detail route：`IA CHANGE / OUT OF SCOPE`。

## 8. Shared Task Drawer decision

`SHARED TASK DRAWER: RECOMMENDED — IMPLEMENT IN 5.3C, NOT 5.3B`

Evidence supporting a stable shared owner:

1. Today already has a URL-addressable canonical Task inspect/edit surface.
2. Projects and Today use the same `updateTeamTaskAction`, `submitTeamWorkResultAction`, `MemberCheckboxPicker`, field semantics and Task authorization predicate.
3. Projects task/search/action URLs already contain `task=<id>`; no new route is required.
4. `app/page.js` already parses the task query and `TeamWorkspace` already receives `focusTaskId`; Projects only needs bounded prop plumbing.
5. A second real consumer now justifies a direct shared component and `task-overlay.css`; it did not justify a generic overlay framework earlier.

Required 5.3C shape:

- Mechanically extract Today `TaskEditDrawer` to a direct file such as `components/team-workspace/TaskEditDrawer.js`.
- Accept only stable inputs: `state`, `task`, `returnView`, and a concrete close href/anchor contract if needed.
- Today and Projects import it directly; no Context, registry or dependency injection framework.
- Preserve every current field, defaultValue, hidden value, required/min contract, action, result dialog and CommentThread.
- Keep `returnView=today|projects`; Projects close returns to Projects and preserves the task anchor when appropriate.
- Keep Today main page screenshots diff 0.
- A read-only actor must retain result/comment capabilities currently available in Projects; edit controls must not imply broader server authorization.

Why this is not safe to combine with 5.3B: it touches three product files, changes permanent interaction presentation, adds Projects overlay states, changes member-visible affordances, and requires a new pointer/runtime matrix. Combining that with the Project facts/container migration would make a failed screenshot unable to distinguish canvas hierarchy from overlay behavior.

## 9. Drawer / Dialog responsibility

### Approved object boundary

`Drawer = persistent Task inspect / edit work`

Appropriate contents：identity, description, work type, project, assignee, collaborators, waiting, priority, status, blocker, result/evidence, comments.

`Dialog = short transaction`

Appropriate current transactions：Create Project, Create Task, Add Member, Create Milestone, Create Risk, Create Decision, Submit Result, add Comment and Delivery create forms.

This boundary fits the current product. It does not authorize a new client router or change to Server Actions.

### FormDialog reality and blast radius

Current `FormDialog` is:

```text
trigger button
native dialog
└─ dialog-card
   ├─ dialog-heading: title + close X
   └─ caller-provided body/form
```

It has no semantic footer node and no explicit Cancel button. The submit button belongs to each caller form. There are 29 direct call sites across 10 files: Projects 12, Today 1, CommentThread 1, Personal Projects 2, Personal Task 3, Personal Knowledge 5, New Task 1, MemberRow 1, Members 1 and Integrations 2.

Therefore:

- Do not change global `FormDialog` JSX in 5.3B.
- 5.3C may apply `.team-workspace-app`-scoped overlay presentation to the existing DOM.
- Do not add a generic Header/Body/Footer API merely for visual symmetry.
- If a true footer API becomes necessary, it needs a separate cross-consumer contract and is not Phase 5.3 authorization.

## 10. Project visual target

`PROJECT OBJECT: PROJECT WORKSPACE CANVAS`

The first read order should be:

1. Project identity：name and goal.
2. Lifecycle：status.
3. Operational facts：owner, stage, deadline, next milestone, open risk.
4. Collaboration：members, departments, waiting / handoff.
5. Work：Tasks.
6. Governance：Milestones, Risks, Decisions.
7. Optional domain subsystem：Delivery outer bridge.

### Project header contract

| Current item | Semantic role | Target presentation |
|---|---|---|
| Project name | IDENTITY | dominant H2/H3 object title |
| Goal | DESCRIPTION | readable secondary body, not a badge |
| Status | LIFECYCLE STATUS | the only permanent colored status surface |
| Company / department line | SCOPE METADATA | neutral plain metadata, not status pill |
| Deadline | DATE | secondary context with tabular date |

No fake tabs and no equal pill treatment.

### Project Facts contract

Current duplicate facts:

- Project members appear in both `team-project-health` and `project-collaboration-summary`.
- Project owner appears as collaboration fact and again as always-visible editable control.
- Scope appears in the header, collaboration departments and editable scope control.

No business information may be deleted. 5.3B may merge presentation into one facts rail / metadata grid and move owner/scope editing into a clearly secondary inspect/settings area. Target fact roles:

- lifecycle/status;
- owner;
- current stage;
- deadline;
- next milestone;
- open risk count;
- participating members;
- departments;
- current waiting/handoff.

The same value must not be presented as two equal read-only facts.

### Project controls

- Page primary：`＋ 新建项目` within the page heading context.
- Project primary：`＋ 新建任务`.
- Project secondary：Add Project Member.
- Project tertiary：Comment.
- Owner/scope Save：Project settings action, not a peer of New Task.
- Governance create buttons are primary only inside their opened subsection/dialog context.

This prevents the current row of Save / Add Member / Comment / New Task from appearing as four equal actions.

## 11. Tasks and governance target

### Task list

Target：`scan first → inspect second → edit on demand`。

The compact row must preserve visible status, title, summary, blocker, deadline, source, assignee, collaborators, waiting and project. It must not hide a field with CSS to simulate lower density.

### Milestones

Keep native `details`. Use heading + count + compact rows + status + due date + create action. Rows use divider rhythm, not a new Card.

### Risks

Severity and lifecycle status remain distinct. High risk may use restrained danger text/marker; do not make the whole row red. Owner and status action remain unchanged.

### Decisions

Treat as Project memory/evidence: title + decision + existing actor data when available. It is not a Task and must not inherit Task status treatment.

### Native details

`KEEP` all native `details` / `summary` behavior. Re-style summary/header only. No client tabs, no fake tabs, no client state.

## 12. Delivery and MemberPanel

### Delivery Module

`DELIVERY MODULE: IN SCOPE OUTER ONLY`

5.3B may align the Project subsystem heading, disabled enable row and enabled Delivery outer boundary with the Project Canvas. It must not redesign cohort/group/learner/day-plan/exception internals or claim their forms have V5 completion. Internal Delivery stays current and requires its own later domain phase if touched.

The deterministic fixture has Delivery disabled, so enabled Delivery internals currently have static source/action protection only and no direct PNG/runtime interaction coverage.

### MemberPanel

MemberPanel is secondary organizational context, not the Project operating surface. It stays after Project lists and keeps the same members/settings href and owner/member copy. 5.3B may flatten its visual boundary and lower its weight; it must not delete or relocate member management behavior.

## 13. Card Soup baseline and target

Measurement excludes form-control borders, row dividers, focus rings, Shell menus and overlay surfaces. Deterministic fixture produces the same nine structural full-outline/rounded surfaces at 390, 1024 and 1440:

| Surface | Page count | Per active Project |
|---|---:|---:|
| Project outer Card | 1 | 1 |
| Project health | 1 | 1 |
| Collaboration summary | 1 | 1 |
| Task / milestone / risk / decision details | 4 | 4 |
| MemberPanel | 1 | 0 |
| Delivery enable card | 1 | 0 |
| Total | 9 | 7 |
| Shadow surfaces | 0 | 0 |

Nested full-outline depth from Task row to Project context is 2: Project outer + Task details. The Task row itself is divider-based after Light OS and is not counted as a full Card.

### 5.3B quantitative target

| Metric | Before | Target |
|---|---:|---:|
| Full-outline/rounded surfaces per active Project | 7 / 7 | at most 1 / 1 |
| Full-outline/rounded surfaces in current fixture Projects body | 9 / 9 | at most 2 / 2 |
| Nested full-outline depth to Task | 2 | at most 1 |
| Shadow structural surfaces | 0 | 0 |
| Pill-like semantic entries per active Project | 7 | 1 lifecycle status; scope/count become plain metadata |

The second allowed page boundary is the optional Delivery outer bridge. Facts, Tasks, Milestones, Risks and Decisions must use spacing/dividers/background contrast inside the Project object, not five new cards.

### 5.3C permanent-form target

| Task metric | Before | Target |
|---|---:|---:|
| Permanently visible select/input/textarea | 5 | 0 |
| Permanent collaborator disclosure | 1 | 0 |
| Permanent inline submit | 1 | 0 |
| Visible Task actions in row | 3 | at most 1 inspect affordance |
| Fixture Task height at 1440 | 264px | scan row, target ≤120px |
| Fixture Task height at 390 | 692px | scan row, target ≤180px |

These height targets are fixture diagnostics, not global CSS fixed heights. Content must not be clipped to hit them.

## 14. Responsive contract

### 1440

- Keep 1,168px Team canvas and 224px Shell rail.
- Project is a full-width operating workspace, not a kanban or dashboard card grid.
- Facts may use a readable metadata grid; Task and governance rows remain high-density but not crowded.

### 1024

- Current actual canvas is 764px; there is no Projects PNG snapshot.
- Facts and controls must wrap into deliberate groups; do not shrink text or force all fields/actions into one row.
- 5.3B must retain browser + computed coverage even if no new committed 1024 PNG is approved.

### 390

- Current document is 2,867px and one Task is 692px.
- Facts stack; native details remain collapsible; Task becomes scan-first.
- Shared Drawer, if implemented in 5.3C, remains full-width/full-height with its own scroll and no horizontal overflow.
- Current drawer at 390 has `clientHeight=844`, `scrollHeight=1128`; header, Save and secondary actions are not sticky. Do not claim a sticky footer without a separately approved DOM regrouping.

## 15. CSS ownership and legacy retirement plan

### Current Projects owners

| Owner | Matching current Project rules | Selector entries | Declarations | Role |
|---|---:|---:|---:|---|
| `app/globals.css` | 37 | 47 | 120 | principal Project/Task structure + responsive |
| `light-operating-system.css` | 11 | 16 | 24 | later Project/Task visual winners |
| `company-pilot.css` | 21 | 38 | 52 | Delivery + mixed Report/Tool selectors |
| V5 Project owner | 0 | 0 | 0 | not started |

The Globals total includes one dormant `task-collaboration-grid` rule; do not delete it through a broad token match. Company Pilot contains mixed selector lists; only Delivery-specific selector arms may move, leaving Report/Tool consumers intact.

### Current overlay owners

| Owner | Matching rules | Selector entries | Declarations |
|---|---:|---:|---:|
| `app/globals.css` | 18 | 19 | 81 |
| `light-operating-system.css` | 1 | 1 | 1 |
| V5 overlay owner | 0 | 0 | 0 |

### Approved future file plan

```text
5.3B: app/styles/v5/team-projects.css
5.3C: app/styles/v5/task-overlay.css
```

- `team-projects.css` must be 100% `.team-workspace-app` scoped and retire exact Team Project-only Globals/Light owners in the same commit.
- Company Pilot mixed selector lists must be split mechanically; Report/Tools declarations remain.
- `task-overlay.css` is justified only when Today and Projects are both direct consumers.
- Team-only Task Drawer rules may move to `task-overlay.css`.
- Shared global FormDialog rules must remain for Personal/Settings consumers; Team may use a root-scoped winner with an explicit future retirement point.
- Do not create `primitives.css`, generic `overlays.css` or a universal ProjectCard in 5.3.

## 16. Snapshot and computed-style contract

### Current direct baseline reality

- Projects PNG：`projects-desktop-1440.png`, `projects-mobile-390.png` only.
- There is no Projects 1024 PNG.
- Today Drawer PNG：390 + 1440.
- Today Result Dialog PNG：390 + 1440.
- Projects Create Project / Task / Member / Milestone / Risk / Decision / Comment / Result dialog PNG：0.

### 5.3B direct snapshot targets

- Update only the two existing Projects direct PNGs.
- Before/after/diff review is mandatory.
- The other 36 existing PNGs must diff 0.
- Today body, Today Drawer, Today Result Dialog and all Team Shell computed fields remain frozen.

### 5.3C overlay targets

Existing baselines that may change intentionally only after explicit approval:

- Today Task Drawer 390 / 1440.
- Today Result Dialog 390 / 1440, only if Team-scoped Dialog presentation changes.

New Projects overlay baselines recommended at 390 / 1440:

- Shared Task Drawer.
- Create Project dialog.
- Create Task dialog.
- Add Member dialog.
- Milestone dialog.
- Risk dialog.
- Decision dialog.
- Project Comment dialog.

Result form may reuse the existing Today result visual contract, but Projects must still get pointer/runtime coverage. Delivery internal dialogs are deferred with Delivery deep redesign and are not claimed as V5-complete.

### Limited computed guards

5.3B may add only:

- `projectsWorkspace`: display / width / padding / overflow.
- `projectObject`: display / padding / border-width / border-radius / background / overflow.
- `projectFacts`: display / grid-template-columns / gap / padding / border-width / background.
- `projectControls`: display / gap / flex-wrap / padding.
- `projectTaskList`: display / padding / border-width / background.
- `projectTaskRow`: display / grid-template-columns / gap / padding / border-width / border-radius / background.

5.3C should reuse existing `taskDrawer`, `taskDrawerPanel`, `dialog` guards and add only a field needed to prove the newly approved sticky/scroll/action model. Do not snapshot every CSS property.

## 17. Runtime coverage audit

| Path | Static contract | Browser pointer | Visual PNG | Current status |
|---|---|---|---|---|
| Projects render + TopNav | source | yes | 390/1440 | covered |
| Active Project facts + one Task | source | visible only | 390/1440 | visual only |
| Projects Task edit/save | action/RPC tests | no | no overlay | gap |
| Projects Task result | source/action | no | no | gap |
| Projects Project create | source/action | no | no | gap |
| Add Project member | source/RLS | no | no | gap |
| Project comment | source/RPC | no | no | gap |
| Create Task | source/action | no | no | gap |
| Milestone create/update | source/RLS | no | no rows in fixture | gap |
| Risk create/update | source/RLS | no | no rows in fixture | gap |
| Decision create | source/RLS | no | no rows in fixture | gap |
| Done/archived grouping | source | no | fixture absent | gap |
| Enabled Delivery internals | source/RLS | no | fixture absent | deferred gap |
| Today Drawer open/close | source | real pointer | 390/1440 | covered |
| Today Result Dialog open/close | source | real pointer | 390/1440 | covered |
| Member Projects affordances | source + one read-only audit | no action | no role-specific PNG | partial |

Current browser regression does not submit any Project action. Current unit tests protect underlying Task/Project/domain behavior but no test reads `ProjectsView.js` as a complete action/field contract. 5.3B/5.3C must add test-only deterministic source/runtime protection without changing fixture semantics merely for prettier screenshots.

Minimum 5.3C pointer matrix:

1. Owner Projects Task row → Drawer → close.
2. Owner Projects Drawer → Result Dialog → close.
3. 390 same path by real pointer, no keyboard shortcut.
4. Create Project, Create Task, Add Member, Milestone, Risk, Decision and Comment dialogs each open/close by pointer.
5. Member Projects task inspect opens read-only/editable state exactly matching current server permission contract; result/comment remain reachable.
6. No form submission is required for a visual migration unless a deterministic mock round trip is explicitly approved.

## 18. Failure conditions

Reject implementation if it:

- turns Project into a larger decorative Card;
- replaces facts with four small Cards;
- leaves permanent Task forms and only changes colors;
- uses the same Card/status treatment for Task, Risk and Decision;
- hides forms with CSS;
- deletes or renames any field/hidden value/action/ID/aria;
- introduces client tabs or a selected-project store;
- changes Task RPC, RLS, role semantics or result/comment permission;
- deep-redesigns Delivery;
- changes global FormDialog JSX without a separate 29-call-site contract;
- modifies Today main composition;
- accepts blanket snapshot updates;
- uses retry/sleep/error suppression to hide hydration `#418` or any new runtime error.

## 19. Implementation authorization matrix

| Proposed change | Classification | Phase |
|---|---|---|
| Project Canvas, facts hierarchy, action weight, details rows | VISUAL ONLY; bounded Projects JSX may be required to merge duplicate presentation | 5.3B |
| MemberPanel visual flattening | VISUAL ONLY | 5.3B |
| Delivery outer bridge alignment | VISUAL ONLY | 5.3B |
| Shared Task Drawer extraction | PRESENTATION INTERACTION + mechanical shared component extraction | 5.3C |
| Projects `task` query opens Drawer | PRESENTATION INTERACTION | 5.3C |
| Remove permanent inline Task form after Drawer parity | PRESENTATION INTERACTION | 5.3C |
| Team-scoped Dialog styling on existing DOM | VISUAL ONLY | 5.3C |
| Global FormDialog API/footer rewrite | CROSS-PRODUCT COMPONENT CHANGE | OUT OF SCOPE |
| New project route/tabs/store | IA CHANGE | OUT OF SCOPE |
| Permission/action/data changes | PRODUCT SEMANTIC CHANGE | OUT OF SCOPE |

## 20. Final contract

```text
PHASE 5.3A VERDICT:
READY / IMPLEMENTATION SPLIT REQUIRED

PROJECT TARGET MODEL:
Project Identity → Operational Facts → Collaboration → Project Work →
Project Governance → Optional Delivery Outer Bridge

PROJECT OBJECT:
WORKSPACE CANVAS

TASK CURRENT DENSITY:
5 visible permanent fields + 1 collaborator disclosure + 1 permanent Save;
3 visible Task actions; 264 / 314 / 692px at 1440 / 1024 / 390

TASK TARGET INTERACTION:
SCAN FIRST → URL-ADDRESSABLE INSPECT → EDIT ON DEMAND

SHARED TASK DRAWER:
RECOMMENDED — 5.3C

DIALOG MODEL:
SHORT TRANSACTION; preserve native FormDialog DOM; Team-scoped visual owner only

PROJECT PRIMARY ACTION:
NEW TASK (inside Project context); NEW PROJECT remains page-heading primary

DELIVERY MODULE:
IN SCOPE OUTER ONLY

JSX CHANGE REQUIRED:
YES — bounded Projects facts/control presentation in 5.3B;
shared Task overlay plumbing/extraction in 5.3C

SHARED COMPONENT EXTRACTION:
YES — TaskEditDrawer only, after two stable consumers exist

V5 CSS FILE PLAN:
5.3B team-projects.css
5.3C task-overlay.css

LEGACY RETIREMENT PLAN:
retire exact Team Project-only Globals/Light owners in 5.3B;
split Company Pilot mixed selectors; move Team-only Drawer owner in 5.3C;
retain shared FormDialog base for non-Team consumers

CARD SOUP BASELINE:
9/9 page structural full-outline/rounded; 7/7 per active Project;
nested Task context depth 2; shadow 0

CARD SOUP TARGET:
≤2/2 current fixture page; ≤1/1 per active Project;
nested Task context depth ≤1; shadow 0

PERMANENT TASK FORM CONTROLS:
5 visible fields + 1 disclosure + 1 Save → 0 permanent form controls

DIRECT SNAPSHOT TARGETS:
5.3B existing Projects 390 + 1440 only

OVERLAY SNAPSHOT TARGETS:
5.3C existing Today Drawer/Result + new Projects Drawer and representative
Project/Create/Task/Governance/Comment dialogs at 390 + 1440

UNTOUCHED SNAPSHOTS:
5.3B 36 existing PNG diff 0; 5.3C Today main + all non-overlay surfaces diff 0

RUNTIME COVERAGE GAPS:
all Projects writes/dialogs; done Projects; populated governance; enabled Delivery

RECOMMENDED IMPLEMENTATION SPLIT:
5.3B + 5.3C

PHASE 5.3B READY:
YES — PROJECT WORKSPACE CANVAS ONLY
```

Phase 5.3B must be separately authorized. This audit does not start implementation, modify snapshots, merge main or deploy Alibaba Cloud.

## 21. Baseline verification

- `npm test`：126/126 PASS。
- `npm run build`：PASS。
- `npm run test:browser`：15/15 PASS across 390 / 1024 / 1440。
- 390 Task Row → Today Drawer → Result Dialog real pointer click：PASS。
- `npm run test:visual`：42 passed / 12 skipped。
- Existing PNG：38/38 current baseline diff 0；snapshot update `NONE`。
- Computed contracts：6/6 PASS；update `NONE`。
- pageerror / console error / ReferenceError：0。
- horizontal overflow：0 in the existing three-viewport browser/visual gates。
- Hydration `#418` recurrence：0。
- Product JSX / JS / CSS / tests / fixture / snapshot / action / backend / database / Migration modification：`NONE`。
