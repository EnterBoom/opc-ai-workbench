# Phase 5.5A — Personal Workspace V5 Parity + Legacy Retirement Contract Audit

## 1. Verdict

**PHASE 5.5A VERDICT: `READY / IMPLEMENTATION SPLIT REQUIRED`**

**CONSTITUTION GATE: `PASS`**

Phase 5.5 may proceed as presentation migration only. Personal is not a Team duplicate product. The valid convergence target is one visual language, direct CSS ownership and equivalent overlay/form quality while Personal keeps its existing project, task, content, knowledge, run and review capabilities.

Phase 5.5B is ready only for **Personal semantic root + Shell + Today**. Projects/Task and Knowledge must remain later, separate slices.

**PERSONAL TARGET: `ONE V5 VISUAL LANGUAGE / DISTINCT PERSONAL PRODUCT SEMANTICS`**

## 2. Change Gate

| Gate | Audit result |
|---|---|
| GOAL | Freeze the current Personal presentation, interaction, URL and legacy-retirement contract before V5 implementation. |
| SCOPE | Read-only source/CSS/snapshot audit plus deterministic 390/1024/1440 runtime measurement. Documentation only. |
| NON-GOALS | No JSX/CSS/test/snapshot/fixture/action/data/router implementation; no Team, Management or Settings migration. |
| PRODUCT EXPANSION | **NONE** |
| DATA IMPACT | **NONE** |
| PERMISSION IMPACT | **NONE** |
| REGRESSION RISK | Hidden-mounted views, PersonalKnowledge multi-mode workflow, rich PersonalTaskCard, shared global FormDialog and legacy selectors with Management/Settings consumers. |
| LEGACY IMPACT | Exit conditions are defined; this audit retires **zero** selectors. |

No new long-term product decision was required. `docs/DECISIONS.md` is unchanged.

## 3. Evidence Baseline

- Branch: `codex/opc-visual-system-v5`
- Audited HEAD: `5101a786fcd32ab903271ab3dc6a2e7ef4d8b851`
- Product source modification: **NONE**
- CSS modification: **NONE**
- Test modification: **NONE**
- Snapshot update: **NONE**
- Migration: **NONE**
- Deterministic Personal fixture: `tests/visual/fixtures/personal`
- Runtime clock: repository-owned visual clock, `2026-08-24T12:00:00+08:00`, `Asia/Shanghai`

Verification:

| Gate | Result |
|---|---|
| `npm test` | **138/138 PASS** |
| `npm run build` | **PASS** |
| `npm run test:browser` | **30/30 PASS** |
| `npm run test:visual` | **63 PASS / 24 SKIP** after using the same ignored local environment as the accepted baseline |
| Existing PNG | **59/59 diff 0** |
| Existing computed contracts | **6/6 PASS** |
| Snapshot update | **NONE** |

The first isolated visual run produced two Integrations-only diffs at 390/1440 because the audit worktree did not contain the ignored `.env.local`; Personal and Team targets were already diff 0. A temporary ignored symlink to the repository's existing local environment was used for the full read-only rerun, then removed. The accepted full rerun was 63/24 with every existing baseline diff 0. No snapshot was accepted or rewritten.

## 4. Current Personal Architecture

### 4.1 Composition

`app/page.js` is a 461-line server orchestration boundary. In Personal mode it computes all view data and renders:

- `PersonalTodayView` — 180 lines
- `PersonalProjectsView` — 293 lines
- `PersonalContentView` — 64 lines
- `PersonalKnowledgeView` — 491 lines / 27,894 bytes
- `PersonalRunsView` — 98 lines
- `PersonalReviewView` — 53 lines
- `PersonalTaskCard` — 219 lines
- `NewTaskDialog` — 37 lines

The Phase 4 component boundaries remain valid. Phase 5.5 is not authorized to merge these surfaces or re-open the server-component extraction.

### 4.2 Hidden-mounted architecture

Today, Projects, Content, Knowledge and Runs are always rendered and switched with `hidden`; Review is conditionally rendered only when active.

Deterministic runtime measurement on the ordinary Personal routes:

| Measure | Today/Projects/Content/Knowledge/Runs route | Review route |
|---|---:|---:|
| Descendants under `main` | 1,180 | 1,207 |
| Forms | 20 | 20 |
| Dialogs | 10 | 10 |
| `main.innerHTML` characters | ~51.5K | ~52.4K |

The hidden Projects subtree alone contains 607 descendants, 18 forms and 9 dialogs; the hidden Today subtree contains 264 descendants. Consequences:

- a Personal root selector can match every mounted view, not only the visible view;
- a broad form/dialog rule has a larger blast radius than the active screenshot suggests;
- inactive client islands and native dialogs still contribute HTML/hydration weight;
- visual tests must assert the active root and must not infer ownership from DOM presence alone;
- CSS implementation must use `.personal-workspace-app` plus a view/object selector, not route or `[hidden]` hacks.

There is no measured runtime error or correctness failure that justifies changing this render architecture in Phase 5.5. It remains frozen; performance work requires a separate evidence-backed phase.

## 5. Semantic Root and Shell Contract

### 5.1 Recommendation

**PERSONAL SEMANTIC ROOT: `RECOMMEND ADDITIVE .personal-workspace-app IN 5.5B`**

Add, in Phase 5.5B, the semantic class without removing current classes:

```jsx
<main className="page-shell workspace-app personal-workspace-app">
```

Future Personal V5 selectors default to `.personal-workspace-app ...`.

Contract:

- root-scoped selector entries: **100%**
- bare selectors: **0**
- `!important`: **0**
- `:has()`: **0**
- route/query selectors: **0**
- new Personal token namespace: **0**; reuse `--v5-*`

This is safe as an additive presentation hook: Team already has `.team-workspace-app`; Management uses `.management-page`; Settings has neither root. Do not widen `.team-workspace-app` rules to `.workspace-app`.

### 5.2 Shell target

**PERSONAL SHELL TARGET: `PERSONAL OPERATING SHELL`**

Reuse the Team V5 language for typography, spacing, navigation rhythm, focus treatment, semantic colors, form controls and overlay quality. Keep Personal copy, Personal nav destinations, `.scope-banner.personal`, current URL generation and WorkspaceTools behavior.

The future Personal owner must cover:

- root/shell width and gutters;
- TopNav/mobile bottom navigation under the Personal root;
- Personal scope banner;
- Page heading and WorkspaceTools placement;
- Personal-scoped FormDialog presentation and shared form treatment.

It must not alter Management, Settings, Login or Team computed styles.

## 6. Frozen Product Semantics and Targets

### 6.1 Today

Current objects, all frozen:

- identity hero and greeting/date/completion summary;
- four navigational metrics;
- immediate focus tasks;
- overdue/waiting/closing/run attention;
- planning board, month calendar and timeline;
- project progress;
- recent Codex runs;
- New Task dialog.

**TODAY TARGET: `PERSONAL OPERATING HOME`**

Information authority:

1. Immediate Work
2. Operational Attention
3. Planning Context
4. Project Context
5. Codex Evidence / Runs
6. Summary Metrics

The Metric Grid remains navigation but is not the highest-authority object merely because it currently sits below the hero. Do not copy Team's Plan → Top 3 → Quick → Task Map DOM; Personal has different semantics.

### 6.2 Projects

Current objects, all frozen:

- active/closing/done/archived scopes;
- project tabs and selected project query;
- 30-day timeline and task bars;
- dependency schedule suggestions with explicit confirmation;
- project create/edit/status lifecycle;
- closing summary, completed history, reopen and AI retrospective draft;
- richer Personal Task execution surface.

**PROJECTS TARGET: `PERSONAL PROJECT WORKSPACE`**

Recommended reading order:

1. Project scope and selected Project identity
2. Project outcome, stage, next action, owner and lifecycle
3. Planning context: timeline and dependency suggestions
4. Task execution
5. Governance/closeout/retrospective

Timeline and suggestions are planning objects, not decorative Project-card content. Closeout is a human-confirmed governance transition, not a status badge.

The current 390px timeline is 362×251 with zero horizontal overflow, so mobile summary + drill-in is a presentation option from the Phase 5 roadmap, not a correctness repair. If 5.5C uses it, the same `buildProjectTimeline` result, task/project links and access to every timeline row must remain; the new disclosure requires a real pointer/browser guard and a targeted mobile snapshot.

### 6.3 Task

`PersonalTaskCard` freezes:

- status, title, date, summary and Project relation;
- structured checklist progress and metric results;
- legacy unstructured state and AI structuring/edit flow;
- blocker and artifact path;
- Codex candidate brief, run state and candidate link;
- schedule, assignee and dependencies;
- comments;
- task status/blocker update and Codex run action.

Static source contains 7 direct form sites and 3 FormDialog sites in `PersonalTaskCard`; `TaskEditorForm` supplies dynamic metrics/checklist editing. This is not equivalent to Team's drawer, whose domain is assignee/collaborator/waiting/priority/status/result/comment.

**TASK TARGET: `KEEP INDEPENDENT PERSONAL TASK OBJECT / VISUAL MIGRATION ONLY`**

- Keep native `<details>` in 5.5C.
- Do not approve an inspect/drawer interaction rewrite in Phase 5.5.
- Reuse Team overlay styling principles only for existing Personal dialogs.
- A future shared shell is possible only after both sides expose the same stable capability boundary; no such boundary exists today.

### 6.4 Content

Current object is a real Personal content workflow: five stages, content items, status, next action, source path and task creation linkage.

**CONTENT TARGET: `PERSONAL CONTENT WORKFLOW`**

Do not reuse Team's Product Boundary State semantics. Use compact workflow progression and item rows while preserving current links and content-task query wiring.

### 6.5 Knowledge

**KNOWLEDGE TARGET: `HUMAN-CONFIRMED KNOWLEDGE WORKBENCH`**

`PersonalKnowledgeView` has 11 form sites, 5 FormDialog sites and 9 imported server actions. The complete mode/state contract is below.

| Mode/state | Entry/query | Visible object | Actions/forms | Freeze / missing visual branch |
|---|---|---|---|---|
| Overview | `view=knowledge` | four action metrics, primary actions, module inventory | links to review/distill/organize/chat | Existing PNG only for this mode. |
| Organize / no batch | `knowledge=organize` | material selector | start distillation batch | Runtime covered; no PNG. |
| Organize / batch running | active batch status `running` | locked batch state | no unsafe apply | Fixture does not cover. |
| Organize / batch ready | active batch status `ready` / `batch` | proposals, evidence, Markdown preview | apply/keep/defer decisions; atomic batch apply | Fixture does not cover proposals. |
| Organize / batch failed | active batch status `failed` | explicit error | safe retry path through source selection | Fixture does not cover. |
| Distill/capture | `knowledge=distill`, local Personal only | raw judgment capture | create intake, optional Project link | Runtime covered; no PNG. |
| Review/questions | `review=questions` | question evidence/source | answer creates intake; does not directly confirm knowledge | Runtime covered; no PNG/dialog baseline. |
| Review/documents/review | `review=documents&doc=review` | document excerpt/source | confirm original or revise then validate/write | Runtime covered; no PNG/dialog baseline. |
| Review/documents/draft | `doc=draft` | draft documents | individual and conditional batch confirmation | Fixture lacks multi-item batch. |
| Review/documents/gaps | `doc=gaps` | evidence gaps | explicit review/revision | Runtime covered; no PNG. |
| Review/intakes | `review=intakes` | pending local intake + Workspace draft | promote one/all; confirm/reject Workspace knowledge | Empty-guide branch covered; populated/batch branches missing. |
| Knowledge unavailable | `knowledge.available=false` | warning/error | no false success | Fixture does not cover. |
| Workspace-backed knowledge | non-empty `workspace` | private workspace wording/chat/update action | update Workspace knowledge | Local visual fixture does not cover. |
| Inventory | all available modes | eight module rows | read-only counts | Existing overview PNG covers only populated local state. |

The AI-candidate/confirmed-knowledge boundary is immutable: proposal generation does not apply, intake promotion does not confirm, and document/proposal mutations remain explicit human actions.

### 6.6 Runs

Current object is candidate acceptance, not a trace-only list. It includes `running/proposed/accepted/failed`, task relation, sources, artifact preview/path, error, `focusRunId` open state and `acceptOpcRunAction`.

**RUNS TARGET: `EXECUTION EVIDENCE + CANDIDATE ACCEPTANCE`**

Reuse divider-led execution metadata from Team, but keep the proposed candidate and explicit acceptance action visually stronger. Do not flatten the candidate into a passive row.

### 6.7 Review

Personal Review is a small, read-only Daily/Weekly synthesis built from existing tasks/events/results. It shares the authority principle **Evidence > Synthesis > AI**, but it has neither Team history nor growth panels.

**REVIEW TARGET: `PERSONAL EVIDENCE REVIEW`**

Use CSS migration only. Do not create a shared Review component or invent missing Team sections.

### 6.8 Dialog / Forms

Personal consumers include Create Project, New Task, Edit Project, Edit/AI Task, Schedule/Dependency, Comment and five Knowledge dialog sites. `FormDialog.js` DOM/API and native-dialog behavior stay frozen.

**DIALOG TARGET: `PERSONAL-SCOPED V5 TRANSACTION OVERLAY`**

`.personal-workspace-app .form-dialog` may adapt Team's sizing, backdrop, heading, close affordance, field focus and mobile edge behavior. Do not import Team's capability-specific drawer DOM or change FormDialog API. The global dialog owner remains until Settings migrates in 5.6.

## 7. Personal/Team Convergence Boundary

| Domain | Domain convergence | Presentation parity | Component reuse |
|---|---|---|---|
| Project | Shared lifecycle/status meanings where already aligned; do not merge data tracks here. | Shared type, metadata, status and divider language. | Keep Project views separate. |
| Task | Preserve collaborator vs assignee vs waiting semantics; Personal also owns metrics/checklists/Codex. | Shared status/form/overlay quality. | Keep PersonalTaskCard separate; no Team Drawer adoption. |
| Knowledge | Both preserve visibility and human confirmation; Personal has mutation/distillation workflow. | Shared resource-row typography only. | Keep separate. |
| Runs | Both expose execution status; Personal additionally accepts candidates. | Shared status/evidence language. | Keep separate. |
| Review | Evidence before derived synthesis. | Adapt reading typography/dividers. | No shared component. |

Presentation parity is approved. Product-feature parity and premature component convergence are not.

## 8. TEAM PATTERN REUSE MATRIX

| Pattern | Team owner | Personal decision | Same semantics? | Future shared? | Risk |
|---|---|---|---|---|---|
| Shell | `v5/team-shell.css` | **ADAPT** under Personal root | Chrome language yes; nav/content no | Tokens only | Medium |
| Page Heading | view owners + Team shell | **REUSE** language, Personal-scoped CSS | Yes | Possible token/contract | Low |
| Task status | Team Today/Projects | **REUSE** semantics/color language | Mostly | Status token possible | Medium |
| Project lifecycle | `team-projects.css` | **ADAPT** | Lifecycle overlaps; object density differs | Tokens only | High |
| Dialog | `task-overlay.css` | **ADAPT** native-dialog presentation | Overlay yes; capabilities differ | Existing FormDialog shell | High |
| Form controls | V5 tokens + Team scoped rules | **REUSE** treatment | Yes | Foundation candidate after 5.6 | Medium |
| Drawer | `TaskEditDrawer` + `task-overlay.css` | **DO NOT SHARE** in 5.5 | No | Re-evaluate after feature-touch audit | High |
| Review evidence | `team-review.css` | **ADAPT** authority/dividers | Principle yes; DOM no | Tokens only | Low |
| Knowledge rows | `team-secondary.css` | **ADAPT** resource-row language | Team index vs Personal workbench | No current shared component | High |
| Runs rows | `team-secondary.css` | **ADAPT** | Team trace vs Personal acceptance | No current shared component | Medium |
| Tool utility rows | `team-secondary.css` | **DO NOT SHARE** | No Personal Tools view | No | Low |
| Empty state | legacy foundation | **REUSE** | Yes | Keep foundation | Low |
| Metadata | Team view owners | **REUSE** type/color/spacing | Yes | Tokens possible | Low |
| Dividers | Team view owners | **REUSE** | Yes | Token-based | Low |

## 9. CSS FILE PLAN

Minimum reasonable owner set: **five files**, delivered in three implementation slices.

| File | Scope | Why it exists |
|---|---|---|
| `app/styles/v5/personal-shell.css` | root, shell/nav, scope banner, page heading/WorkspaceTools, Personal form/dialog treatment | One cross-Personal semantic owner; does not become generic workspace CSS. |
| `app/styles/v5/personal-today.css` | Today hero/metrics/focus/attention/planning/project/run context | Today has its own authority and responsive structure. |
| `app/styles/v5/personal-projects.css` | Projects, timeline/suggestions, PersonalTaskCard, closeout | Project and Task are coupled in current Personal execution surface. |
| `app/styles/v5/personal-knowledge.css` | all Knowledge modes, review/document/intake/distillation/proposal states | Knowledge is too large and stateful to hide in a generic secondary file. |
| `app/styles/v5/personal-secondary.css` | Content, Runs and Review | Three bounded smaller surfaces; selectors remain explicit by object/view. |

Do not create `personal-primitives.css`, `generic-workspace.css`, `universal-v5.css`, a context/provider or a universal card component. Existing `--v5-*` tokens remain the shared visual foundation.

## 10. LEGACY OWNER MAP

All line references describe audited HEAD and are evidence, not implementation instructions.

| Legacy group | Owner now / current consumers | 5.5 target | Exit condition |
|---|---|---|---|
| `.card`, `.hero-card` | Globals + Light OS; app-wide including Personal, Management, Settings, auth/support pages | Personal object rules stop depending on generic Card for hierarchy | **KEEP AS FOUNDATION**; do not remove in 5.5 |
| `.metric-grid`, `.metric-grid .metric*` | Globals 1065+, responsive 5093+; exact Personal Today consumer | `personal-today.css` | **RETIRE AFTER 5.5B** when three viewports and links match |
| `.dashboard-focus-panel` | Globals + Light OS; Personal Today/Review; Team Review now has scoped V5 owner | Personal Today/Review owners | **RETIRE AFTER 5.5D**, splitting mixed Light arms |
| `.dashboard-panel` | Globals; Personal Today | Personal Today owner | **RETIRE AFTER 5.5B** |
| `.dashboard-panel-heading` | Globals + Light OS; Personal Today/Review and Management | Personal view owners | **RETIRE AFTER 5.6**; Management remains a real consumer |
| `.team-today-grid` | Globals + Light OS + IA; Personal Review; Team Review has scoped V5 owner | Personal Review owner | **RETIRE AFTER 5.5D** |
| `.knowledge-grid`, `.knowledge-card` | Globals + Light OS; Personal Knowledge; Team Knowledge has scoped V5 owner | `personal-knowledge.css` | **RETIRE AFTER 5.5D** |
| `.run-list`, `.run-card` | Globals + Light OS; Personal Runs; Team Runs has scoped V5 owner | `personal-secondary.css` | **RETIRE AFTER 5.5D** |
| `.growth-track-item` | Light OS; Management and Team Review | Team already scoped; Management still legacy | **RETIRE AFTER 5.6** |
| `.project-card` | Globals; exact Personal Projects consumer | `personal-projects.css` | **RETIRE AFTER 5.5C** |
| `.task-card`, compact/head/meta/actions | Globals; Personal Today/Projects/Task | Personal Today/Projects owners | **RETIRE AFTER 5.5C** after mixed Today/Projects arms are split |
| `.task-detail`, `.task-detail-body` | Globals; PersonalTaskCard | `personal-projects.css` | **RETIRE AFTER 5.5C** |
| `.project-tabs`, `.project-scope-tabs` | Globals + responsive; Personal Projects | `personal-projects.css` | **RETIRE AFTER 5.5C** |
| timeline/schedule suggestion/closeout rules | Globals; Personal Today/Projects/ProjectTimeline | Personal Today/Projects owners | **RETIRE AFTER 5.5C** after both consumers pass |
| `.form-dialog`, `.dialog-card`, form primitives | Globals; Personal, Settings/Members/Integrations and other support pages; Team has scoped V5 dialog | Personal-scoped owner only for Personal | **RETIRE AFTER 5.6** for dialog shell; buttons/inputs/selects/textareas **KEEP AS FOUNDATION** |
| `.section-heading`, `.section-note` | Globals + Light OS; Personal, Team, Management, Settings | Personal shell/view owners | **RETIRE AFTER 5.6**; Management/Settings block removal |
| `.workspace-tools`, `.tool-button/menu*` | Globals; Team and Personal WorkspaceTools; Team has scoped V5 owner | Personal shell owner | **RETIRE AFTER 5.5B** after exact consumer rescan |
| `.scope-banner` / `.scope-banner.personal` + mobile arms | Globals + Light OS responsive; Personal and Team, Team already scoped | Personal shell owner | **RETIRE AFTER 5.5B** after exact Team/Personal dual verification |
| `.workspace-shell` and 1100/960/720 arms | Globals + Light OS; Personal, Management and Workflow Settings; Team already scoped | Personal shell owner | **RETIRE AFTER 5.6**; Management/Settings block global removal |
| generic mobile nav/body padding | Light OS; Personal, Management/Settings and Team legacy bridge | Personal root-scoped mobile owner | **RETIRE AFTER 5.6**; do not delete shared winner in 5.5 |

### 10.1 LEGACY RETIREMENT OPPORTUNITY

Expected removable/splittable categories after 5.5:

- Personal metric/dashboard Today rules;
- Personal Project, Task card/detail, project tab/scope, timeline/suggestion/closeout rules;
- shared legacy Knowledge and Runs rules because Team already has scoped owners;
- legacy Personal Review `team-today-grid/dashboard-focus-panel` arms;
- global WorkspaceTools and scope-banner rules if the final exact consumer scan confirms only Team + Personal.

### 10.2 LEGACY STILL BLOCKED BY MANAGEMENT/SETTINGS

- `.workspace-shell` and responsive shell/navigation winners;
- `.dashboard-panel-heading` and `.growth-track-item`;
- `.section-heading` / `.section-note`;
- global FormDialog/dialog-card owner;
- app-wide Card, Button, form controls, status and Empty State foundations.

Deleting these in 5.5 would violate the Management/Settings/Login freeze. Their exit is Phase 5.6 or permanent foundation, not an unspecified future.

## 11. CARD SOUP BASELINES

Method: deterministic runtime, dialogs excluded; structural candidates are the current semantic Card/object selectors. `full-outline` requires all four computed borders; `rounded` is a non-zero computed corner radius; `shadow` excludes `none`; nesting is outlined ancestor depth. Counts were identical at 390/1024/1440 unless noted.

| Surface | Structural candidates | Full outline | Rounded | Shadow | Max outlined nesting | Pill-like semantic elements |
|---|---:|---:|---:|---:|---:|---:|
| Today | 7 | 7 | 7 | 0 | 1 | 8 |
| Projects active | 4 | 4 | 4 | 0 | 1 | 9 |
| Content | 2 | 2 | 2 | 0 | 1 | 0 |
| Knowledge overview | 14 | 6 | 6 | 0 | 0 | 0 |
| Knowledge organize/distill | 10 | 2 | 2 | 0 | 0 | 0 |
| Knowledge review modes | 11 | 3 | 3 | 0 | 0 | 0 |
| Runs | 1 | 1 | 1 | 0 | 0 | 0 |
| Review | 2 semantic `.card` classes | 0 | 0 | 0 | 0 | 0 |

Knowledge's eight module items are divider/partial-border rows, not eight full outlined cards. Review's two Card classes are flattened by the current IA winner. The class names overstate the visual Card count in both cases.

### 11.1 Projects object baseline

The deterministic fixture has one active Project visible at a time with two Tasks. It has no closing/done/archived Project rows and no schedule suggestion, so those branches are statically frozen but not measurable with the current fixture.

| Object | 390 | 1024 | 1440 | Border/radius/shadow |
|---|---:|---:|---:|---|
| Project outer | 362×894 | 764×731 | 1168×731 | full border / 12px / none |
| Task ×2 | 334×211 each | 736×171 each | 1140×171 each | full border / 10px / none |
| Task `<details>` | 310×28 each | 712×28 each | 1116×28 each | top divider only / 0 / none |
| Task detail body | 310px wide | 712px wide | 1116px wide | no own outline/radius/shadow |
| Timeline | 362×251 | 764×251 | 1168×251 | full border / 12px / none |
| Schedule suggestions | fixture absent | fixture absent | fixture absent | source contract only |
| Closeout | fixture absent | fixture absent | fixture absent | source contract only |

This is not a new God Card or a Team-level 9-boundary soup. The current semantic boundaries are Project, each executable Task and planning Timeline. 5.5C should reduce dashboard styling and improve reading order, but it has no mandate to flatten real Task objects or chase Team's numeric target. Guardrail: do not increase outline nesting above 1 or introduce decorative shadows/pills.

## 12. SNAPSHOT INVENTORY AND COVERAGE

Current repository baseline: **59 PNG + 6 computed JSON**.

| Family | Current PNG | Viewports / state |
|---|---:|---|
| Personal Today | 3 | 390/1024/1440 main; opens/closes New Task before screenshot |
| Personal Projects | 2 | 390/1440 active Project main |
| Personal Task | 0 | No direct expanded Task snapshot |
| Personal Content | 2 | 390/1440 main |
| Personal Knowledge | 2 | 390/1440 overview only |
| Personal Runs | 2 | 390/1440 proposed run main |
| Personal Review | 3 | 390/1024/1440 |
| Personal Dialogs | 0 | Existing Personal tests exercise some dialogs but capture none |
| Management | 3 | 390/1024/1440 |
| Settings | 6 | Members, Workflow Settings, Integrations at 390/1440 |
| Login | 2 | 390/1440 |
| Team surfaces/overlays | 34 | Current frozen V5 matrix |

Current Personal direct total: **14 PNG**.

### 12.1 Personal coverage matrix

`V` = visual-suite browser assertion; `P` = real pointer interaction; `C` = computed key; `PNG` = direct snapshot.

| Surface/branch | 390 | 1024 | 1440 | Data branch status |
|---|---|---|---|---|
| Today | PNG/V/P/C | PNG/V/P/C | PNG/V/P/C | active tasks, attention, planning, Project progress, proposed run |
| Projects active/waiting | PNG/V/P | one-off runtime only | PNG/V/P | active+waiting Projects; planned/in-progress/waiting/done Tasks |
| Projects closing/done/archived | one-off empty runtime | one-off empty runtime | one-off empty runtime | **fixture absent** |
| Task compact | main PNG | main PNG through Today | main PNG |
| Task expanded/structured | pointer assertion only in Projects flow | none | pointer assertion only | no direct PNG/computed |
| Task unstructured/legacy | source/fixture assertion only | none | source/fixture assertion only | no direct PNG |
| Content | PNG/V | one-off runtime only | PNG/V | populated workflow item |
| Knowledge overview | PNG/V | one-off runtime only | PNG/V | populated local inventory |
| Knowledge organize/distill/review | one-off runtime | one-off runtime | one-off runtime | primary empty/single-item branches only; no PNG |
| Runs | PNG/V | one-off runtime only | PNG/V | proposed candidate only |
| Review | PNG/V | PNG/V | PNG/V | deterministic daily/weekly evidence |
| Personal Dialog | pointer but no PNG; input C | input C | pointer but no PNG; input C | New Task/Create Project only |

`npm run test:browser` remains Team/Login/Settings-focused; current Personal protection lives in the visual browser suite. This is acceptable for the audit but implementation slices must add bounded Personal regression assertions rather than relying only on screenshots.

### 12.2 NEW SNAPSHOT RECOMMENDATION

Do not add a combinatorial state dump. Recommended new set: **13 PNG maximum**, added only in the owning implementation slice.

| Slice | New baseline | Count |
|---|---|---:|
| 5.5B | Personal New Task dialog at 390/1440 | 2 |
| 5.5C | Projects main at 1024; expanded structured Task at 390/1440; Edit/AI dialog at 390/1440; closing Project at 1440; completed/retrospective Project at 390 | 7 |
| 5.5D | Knowledge organize at 1440; distill at 390; document review main at 1440; document review dialog at 390 | 4 |

Knowledge questions/intakes, schedule/comment dialogs, failed/running run states and simple empty states should use source/browser assertions unless implementation reveals a distinct visual pattern. Existing 14 Personal baselines are intentional target snapshots during their owning migration; all Team/Management/Settings/Login snapshots remain untouched.

## 13. COMPUTED PLAN

Extend the existing three `personal-management-computed-styles` contracts; do not add another dump file. Keep the existing Management keys unchanged and add only:

| Key | Future stable locator | Properties |
|---|---|---|
| `personalShell` | `.personal-workspace-app > .workspace-shell` | display, width/max-width, padding, overflow-x |
| `personalTodayPrimary` | stable Today primary semantic class added only if needed | display, width, padding, grid-template-columns, border-radius, background, overflow |
| `personalProjectObject` | `.personal-workspace-app .project-card` | display, width, padding, border-radius, background, overflow |
| `personalTaskObject` | `.personal-workspace-app .task-card` | display, width, padding, border-radius, background, font-size, overflow |
| `personalKnowledgeMain` | explicit Knowledge overview/review root | display, width, padding, grid-template-columns, border-radius, background, overflow |
| `personalRunRow` | `.personal-workspace-app .run-card` | display, width, padding, border-radius, background, font-size, overflow |
| `personalDialog` | `.personal-workspace-app .form-dialog[open]` | display, position, width/max-width, padding, border-radius, background, overflow |

Do not snapshot all CSS properties, every Knowledge submode or every Card class.

## 14. Runtime / Hydration Audit

Read-only browser audit covered 14 route/mode states at 390/1024/1440 = **42 combinations**:

- Today;
- Projects active, closing, done and archived scopes;
- Content;
- Knowledge overview, organize, distill, questions, documents/review and intakes;
- Runs;
- Review.

Results:

- HTTP `< 400`: **42/42**
- visible main/active subject: **42/42**
- pageerror: **0**
- console error: **0**
- ReferenceError text: **0**
- hydration/#418 recurrence: **0**
- horizontal overflow: **0**
- hidden-mounted five-view contract: **preserved in every route**

### RUNTIME COVERAGE GAPS

- closing/done/archived Project objects and closeout/retrospective content are absent from the deterministic fixture;
- dependency schedule suggestions are absent;
- Knowledge ready/failed/running distillation batches and proposals are absent;
- populated/multi-item intake and document batch paths are absent;
- Workspace-backed Personal Knowledge unavailable/update branches are absent;
- Runs has no running/accepted/failed fixture states;
- no real production account, Supabase/Feishu round trip or deployment smoke belongs to this visual contract audit.

## 15. Risk Ranking

| Surface | Risk | Source / blast radius | Legacy retirement value |
|---|---|---|---|
| Shell | **MEDIUM** | hidden-mounted whole app, mobile nav, shared workspace-shell with Management/Workflow Settings | High for scope banner/WorkspaceTools; shell globals remain blocked |
| Today | **MEDIUM** | six different information objects and three viewports | High |
| Projects | **HIGH** | lifecycle scopes, timeline, dependencies, closeout and Task composition; fixture branch gaps | High |
| Task | **HIGH** | 7 forms, 3 dialogs, dynamic metric/checklist editor and Codex candidate flow | Very high |
| Content | **LOW** | small stable workflow; two outlined levels | Medium |
| Knowledge | **HIGH** | 491 lines, 11 forms, 5 dialogs, 9 actions, human-confirmed mutation workflow | Very high |
| Runs | **MEDIUM** | candidate acceptance must not become passive trace | High |
| Review | **LOW** | read-only, two simple synthesis panels | Medium |
| Dialog | **HIGH** | Personal + Settings share global FormDialog owner; mobile transaction surface | Medium now; global retirement blocked to 5.6 |

Highest regression risk is Knowledge, followed by Task/Projects and shared Dialog ownership. Highest safe retirement opportunity is the Personal-specific Project/Task/Knowledge/Run legacy set.

## 16. Recommended Implementation Split

### Phase 5.5B — Personal Shell + Today

- add only the additive `.personal-workspace-app` root;
- implement `personal-shell.css` and `personal-today.css`;
- freeze all current Today objects/links/dialog wiring;
- add two Personal New Task dialog PNG and bounded browser/computed guards;
- retire only exact Shell/Today legacy arms whose Team/Management/Settings consumers are proven safe.

### Phase 5.5C — Personal Projects + Task

- implement `personal-projects.css`;
- preserve native details and every PersonalTaskCard capability;
- cover active, closing and done Project states in deterministic test data before target snapshot acceptance;
- no Team Drawer or FormDialog API rewrite;
- retire Project/Task/timeline/scope-tab legacy owners only after source/action/query and three-viewport gates pass.

### Phase 5.5D — Personal Knowledge + Content + Runs + Review

One release slice with two ordered owner change sets:

1. `personal-knowledge.css` with its full submode contract and target snapshots;
2. `personal-secondary.css` for Content/Runs/Review.

Knowledge is not combined with Projects and must pass its own runtime/snapshot checkpoint before smaller secondary surfaces are touched.

### Phase 5.5E — Personal closure audit

- no new visual direction;
- exact legacy residue/consumer rescan;
- Team/Management/Settings/Login frozen-baseline verification;
- Card Soup, computed, snapshot manifest, runtime/hydration and CSS-root audit;
- authorize only proven retirement, then stop before 5.6.

## 17. Closure Gate

| Closure item | Result |
|---|---|
| GOAL COMPLETED | **PASS** |
| SCOPE CREEP | **NONE** |
| PRODUCT EXPANSION | **NONE** |
| BUSINESS SEMANTIC CHANGE | **NONE** |
| DATA IMPACT | **NONE** |
| PERMISSION IMPACT | **NONE** |
| TEMPORARY LAYER | **NONE** — the temporary ignored environment link was removed and is not repository state |
| NEW TECH DEBT | **NONE** |
| PERSONAL ≠ TEAM FEATURE PARITY | **CONFIRMED** |
| TEAM BASELINE | **FROZEN / DIFF 0** |
| MANAGEMENT / SETTINGS / LOGIN | **FROZEN / DIFF 0** |
| PHASE 5.5B READY | **YES — SHELL + TODAY ONLY** |
| MAIN MERGE | **NOT EXECUTED** |
| ALIBABA DEPLOY | **NOT EXECUTED** |
