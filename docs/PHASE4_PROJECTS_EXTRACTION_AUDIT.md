# Phase 4.3A — Personal Projects Extraction Contract Audit

日期：2026-08-24

Branch：`codex/opc-role-work-loop-ui`

Base / audited HEAD：`a0cefc78fd78617654435243d16c81a5297a60cf`

## Verdict

**PHASE 4.3A VERDICT: READY FOR EXTRACTION**

Personal `view=projects` 可以在 Phase 4.3B 做单一、有界的机械提取。Phase 4.2B 已把 `PersonalTaskCard`、`NewTaskDialog` 和 `EmptyState` 移出 `app/page.js`，Projects 不再需要反向 import page，也没有发现必须改变 action、routing、DOM、CSS 或数据语义才能拆出的 blocker。

**RECOMMENDED PHASE 4.3B BOUNDARY:** 将 `app/page.js:475–716` 的完整 `<section id="projects" className="workspace-section">` 移入一个 Server Component：`components/personal-workspace/PersonalProjectsView.js`。HomePage 继续拥有 searchParams、scope/selection、new-task selected-content derivation、dependency analysis、timeline construction、schedule suggestions 和全部直接 `opcHref` construction。

**NEW REQUIRED SHARED LEAVES: NONE**

**PROPOSED PROPS CONTRACT:** `hidden`, `workspaceId`, `workspaceToolsProps`, `focusTaskId`, `createProject`, `newTask`, `projects`, `tasks`, `members`, `runs`, `comments`, `intakeDrafts`, `planning`, `projectHrefs`；详细 shape 见第 12 节。

**PROPOSED HREF CONTRACT:** HomePage-owned `scopeByName`, `projectById`, `newTaskByProjectId`, `retrospectiveByProjectId`, `runById` 五个有限 family；详细规则见第 9 节。

不要在 4.3B 继续拆 `ProjectCard`、scope tabs、closeout、retrospective 或 task list。现有三个 leaf 已足够支撑完整 Projects View 搬迁。

## 1. Accurate render boundary

当前准确边界为 `app/page.js:475–716`，共 `242` 行：

- root：`section#projects.workspace-section`；
- hidden：`currentView !== "projects"`；
- 起点：Projects section heading；
- 终点：project layout / empty state 后的 root closing tag；
- 下一项 sibling：`<PersonalContentView />`，不属于 Projects。

边界包含且不能遗漏：

1. section heading 与 `WorkspaceTools`；
2. Create Project `FormDialog`；
3. `NewTaskDialog`；
4. `ProjectTimeline`；
5. dependency schedule suggestions；
6. project scope tabs；
7. scoped project tabs；
8. selected project card；
9. edit/status/closeout/reopen flows；
10. retrospective / Knowledge handoff；
11. full `PersonalTaskCard` list；
12. done-history `details` 与 empty states。

TopNav、notice、Personal scope banner、Personal Today、Content/Knowledge/Runs/Review、backend/data loading 都留在 HomePage shell。

## 2. Existing shared leaf audit

| Leaf | Current Projects role | Reverse dependency | 4.3B decision |
|---|---|---|---|
| `PersonalTaskCard` | full task card，包括 task forms/actions、run、dependencies、comments | 不 import `app/page.js` | View 直接 import，保持现有 props |
| `NewTaskDialog` | Projects heading 中的新任务入口 | 不 import `app/page.js` | View 直接 import，HomePage 继续派生 initial values |
| `EmptyState` | 无 task / 无 visible project | 无依赖 | View 直接 import |

三个 leaf 已消除主要 reverse-dependency blocker。不得重新抽象、合并或建立 barrel/shared hub。

## 3. Dependency inventory

分类：A = raw state；B = HomePage derived/orchestration；C = route/href；D = display/domain constant；E = Server Action；F = component；G = local render derivation。

| Dependency | Category | Current use | 4.3B ownership |
|---|---|---|---|
| `currentView` | B | Projects root hidden | HomePage 转为 `hidden` boolean |
| `workspaceId` | A/C | forms、leaf、timeline、route scope | flat prop，语义不变 |
| `workspaceToolsProps` | B/F | heading search/notification tools | HomePage 原对象透传 |
| `params?.create` | B/C | Create Project / New Task initiallyOpen | HomePage 预计算两个 boolean；View 不读 params |
| `activeProjects` | B | timeline、scope count、新任务、task pool | `projects.active` |
| `closingProjects` | B | scope count/data | `projects.closing` |
| `doneProjects` | B | scope count/data | `projects.done` |
| `archivedProjects` | B | scope count/data | `projects.archived` |
| `projectScope` | B/C | active tab、project link scope | `projects.scope`，不在 View 解析 |
| `scopedProjects` | B | tab list | `projects.scoped` |
| `selectedProject` | B | active tab comparison | `projects.selected` |
| `visibleProjects` | B | rendered project card list | `projects.visible` |
| `defaultProjectId` | B | NewTaskDialog | `newTask.defaultProjectId` |
| `newTaskKind/title/summary` | B | selected-content task defaults | `newTask.kind/title/summary`；HomePage 保持计算 |
| `timeline` | B | ProjectTimeline | `planning.timeline`；construction 留 HomePage |
| `scheduleSuggestions` | B | suggestion form | `planning.scheduleSuggestions` |
| `dependencyAnalysis` | B | suggestion source、TaskCard dependencies | `planning.dependencyAnalysis` |
| `state.tasks` | A | counts、cards、suggestion labels | `tasks` raw array |
| `state.members` | A | project forms、NewTaskDialog、TaskCard | `members` raw array |
| `state.runs` | A | latest TaskCard run | `runs` raw array |
| `state.comments` | A | task comment filtering | `comments` raw array |
| `state.intakeDrafts` | A | project retrospective state | `intakeDrafts` raw array |
| `focusTaskId` | B/C | open matching full TaskCard details | flat prop；parse 留 HomePage |
| `PROJECT_STATUS_LABELS` | D | tabs/cards/status options | 4.3B 后可完整机械移动为 View-local constant |
| `WORKFLOW_LABELS` | D | create/edit project workflow options | 4.3B 后可完整机械移动为 View-local constant |
| `TASK_STATUS_LABELS` | D | ProjectTimeline | 从 `PersonalTaskCard` 直接 import，保持唯一 source |
| `opcConstants.projectStatuses` | D | allowed inline status options | View 直接 import `opcConstants`；不复制 values |
| direct `opcHref` results | C | five link families | HomePage 预计算 bounded maps |
| six direct project actions | E | seven form action attrs | View 直接 import原 actions |
| Link/UI leaves | F | complete UI surface | View 直接 import |
| taskCount/projectTasks/progress/draft/latestRun filters | G | JSX map 内展示派生 | 可随 JSX 原样移动 |

不得传入完整 `state`、`params`、`content`、`everything` 或 giant `viewModel`。

## 4. Server Action inventory

### Direct actions

Projects section 有 `7` 个 direct `action={...}` occurrence、`6` 个 unique direct actions：

| Action | Occurrences | Surface |
|---|---:|---|
| `createOpcProjectAction` | 1 | Create Project |
| `applyOpcDependencySuggestionsAction` | 1 | selected schedule suggestions |
| `updateOpcProjectAction` | 2 | edit project；inline status update |
| `closeOpcProjectAction` | 1 | closing → done with closeout summary |
| `reopenOpcProjectAction` | 1 | done → reopened |
| `createOpcProjectRetrospectiveAction` | 1 | generate candidate retrospective |

Phase 4.3B 的 View 可以直接 import 这六个既有 action。禁止 wrapper action、action implementation 修改或 `actions.js` 重构。

### Indirect leaf actions

`NewTaskDialog` 保持：

- `createOpcTaskAction`；
- `suggestOpcTaskStructureAction`。

`PersonalTaskCard` 保持：

- `structureOpcTaskAction`；
- `suggestOpcTaskStructureAction`；
- `toggleOpcTaskChecklistAction`；
- `updateOpcTaskMetricAction`；
- `updateOpcTaskScheduleAction`；
- `upsertOpcTaskDependencyAction`；
- `addOpcCommentAction`；
- `updateOpcTaskAction`；
- `runOpcTaskAction`。

这些间接 action 已由 leaf 自己直接 import；4.3B 不应重新透传或改接线。

## 5. Project lifecycle contract

当前 lifecycle/display contract：

| Status | Scope | Visible controls/behavior |
|---|---|---|
| `active` | active | new-task link、edit dialog、active/waiting/archived status select、full task cards |
| `waiting` | active | 与 active 相同；仍属于 `activeProjects` |
| `closing` | closing | closeout form；不渲染 task stack |
| `done` | done | completed `details` history、reopen、retrospective/Knowledge handoff、history task cards |
| `archived` | archived | status select、history task cards；无 new-task/edit/closeout |

Inline status select 只提供 `active / waiting / archived`。`closing` 不通过 select 完成，而是由现有 project reconciliation + closeout flow处理；`done` 通过 reopen action返回可推进状态。Phase 4.3B 不得重新解释或“优化”这个状态机。

## 6. Scope and selected-project contract

HomePage 当前顺序必须保留：

1. `focusTaskId = params.task`，`selectedProjectId = params.project`；
2. `focusTask = state.tasks.find(task.id === focusTaskId)`；
3. `requestedProject = explicit project || focusTask.project`；
4. `inferredScope`：closing → `closing`，done → `done`，archived → `archived`，active/waiting/unknown → `active`；
5. 合法 `params.scope`（active/closing/done/archived）优先于 inferred scope；
6. `scopedProjects` 从四个已派生集合中选择；
7. `selectedProject` 优先使用 requested project，但仅当它仍属于 scoped collection；否则取 scope 的第一项；
8. `visibleProjects = selectedProject ? [selectedProject] : []`；页面一次只 render 一个 project card；
9. `defaultProjectId` 优先 requested active/waiting project，否则取第一个 active project，否则空字符串。

这些属于 routing/orchestration，必须继续留在 HomePage。View 只渲染已选择的数据，不读取或解释 searchParams。

## 7. Create Project and New Task contracts

Create Project 属于 Projects 私有 UI，应完整留在 `PersonalProjectsView` 内并直接使用 `createOpcProjectAction`。没有第二 consumer，因此：

**CREATE PROJECT DIALOG EXTRACTION: NO**

保持 fields：workspaceId、name、goal、workflow、currentStage、nextAction、ownerId、startDate、deadline，以及原 required/default/placeholder/submit semantics。

New Task 的以下值继续由 HomePage 计算：

- `defaultProjectId`；
- `newTaskKind`（params.kind/content stage）；
- `newTaskTitle`；
- `newTaskSummary`；
- `params.create === "task"` boolean；
- active projects 与 members。

View 仅把 `newTask` bounded group 解包给现有 `NewTaskDialog`，不重新读取 selectedContent 或 params。

## 8. Timeline and dependency suggestions

`dependencyAnalysis = analyzeTaskDependencies(state)` 与 `timeline = buildProjectTimeline(...)` 继续由 HomePage 计算。`ProjectTimeline` 是现有 Client Component；把它作为 leaf import 到新的 Server View 不会把 `PersonalProjectsView` 变成 Client Component。

`scheduleSuggestions = dependencyAnalysis.filter(item => item.suggestion)`。每项当前使用：

- `item.suggestion.taskId` → checkbox value 与 task title lookup；
- `item.suggestion.edge` → “开始/结束”；
- `item.suggestion.date` → 建议日期；
- form action → `applyOpcDependencySuggestionsAction`。

建议生成、冲突分析、checkbox name/value 与 apply semantics 都不能移动或改变。当前 deterministic fixture 有一个 dependency，但没有 date conflict，因此没有渲染 schedule suggestion form；这一支目前只有静态/action contract 保护。

`ProjectTimeline` 内已有自己的 `projectHref` client helper。4.3B 不修改该既有 leaf，不复制它，也不为新 View 创建另一个 route builder。

## 9. Href contract

Projects root 当前直接调用 `opcHref` `5` 次，分为五类：

1. scope：`projects + scope`；
2. scoped project tab：`projects + scope + project`；
3. per-project new task：`projects + create=task + project`；
4. retrospective：local Personal Knowledge `knowledge=organize` 或 `review=intakes`；
5. latest run：`runs + run` 加 `#run-{id}`。

推荐 HomePage 预计算：

```js
projectHrefs = {
  scopeByName,
  projectById,
  newTaskByProjectId,
  retrospectiveByProjectId,
  runById,
};
```

- `scopeByName` 仅含 active/closing/done/archived；
- `projectById` 仅含当前 `scopedProjects`，并保留当前 scope query；
- `newTaskByProjectId` 仅含 active/waiting projects；
- `retrospectiveByProjectId` 仅含当前 done-project draft 的 exact Knowledge href；
- `runById` 仅含现有 runs 的 exact href/hash。

这是五个明确 family，不是全站 registry。禁止把 `opcHref` function 传给 View、复制 helper、import page 或构造 giant route object。

## 10. Retrospective contract

当前每个 visible project 在 JSX 内查找：

```text
kind === project_retrospective && projectId === project.id
```

done project 行为：

- draft `pending` / `failed`：文案“查看 AI 复盘草稿”，href 到 Knowledge intakes；
- draft `promoted`：文案“复盘已进入知识流程”，href 到 Knowledge organize；
- 无 draft 且 local Personal (`!workspaceId`)：显示 `AI 整理复盘` form；
- 无 draft：显示 advisory small text，强调 AI 只生成待确认草稿；
- 有 workspaceId 时 retrospective local action/link 不渲染。

`retrospectiveDraft` lookup 可以作为 presentation-local derivation随 JSX 移动；最终 href 必须由 HomePage map提供。此处跨 Projects → Knowledge，是 High Risk contract，但没有必须改变行为的 blocker。

## 11. PersonalTaskCard contract

Projects full card 当前传入：

- `task`；
- `project`；
- `focusTaskId`；
- `workspaceId`；
- `latestRun`；
- `latestRunHref`；
- `members`；
- active-project `projectTasks` pool；
- task-related `dependencies`；
- task-related `comments`。

`projectTasks`、latestRun、dependency/comment filters 都已经位于 Projects JSX map 内，可随 View 移动。无需创建 ProjectTaskViewModel、factory 或 CRUD abstraction。HomePage 只预计算 `runById` href map，View lookup latestRun 后读取 exact href。

## 12. Proposed props contract

推荐 bounded contract：

```js
export function PersonalProjectsView({
  hidden,
  workspaceId,
  workspaceToolsProps,
  focusTaskId,
  createProject,
  newTask,
  projects,
  tasks,
  members,
  runs,
  comments,
  intakeDrafts,
  planning,
  projectHrefs,
})
```

推荐 shapes：

```js
createProject = { initiallyOpen };

newTask = {
  defaultProjectId,
  kind,
  title,
  summary,
  initiallyOpen,
};

projects = {
  active,
  closing,
  done,
  archived,
  scoped,
  selected,
  visible,
  scope,
};

planning = {
  timeline,
  scheduleSuggestions,
  dependencyAnalysis,
};
```

Raw `tasks/members/runs/comments/intakeDrafts` 保持独立数组，避免伪装成一个 giant state object。View 不接收 params、selectedContent、dashboard、state 或 route function。

## 13. Constants and local render derivation

Consumer check：

- `PROJECT_STATUS_LABELS`：当前只在 Projects section 使用；4.3B 可移动为 View-local constant；
- `WORKFLOW_LABELS`：当前只在 Projects section 使用；4.3B 可移动为 View-local constant；
- `TASK_STATUS_LABELS`：PersonalTodayView、PersonalTaskCard 与 Projects/Timeline 共用；继续从 `PersonalTaskCard.js` import；
- `opcConstants`：page 中当前只为 Projects status options 使用；新的 View 可直接从 `lib/opc.mjs` import。

允许随 JSX 移动的 G 类逻辑：

- project tab task count；
- visible project task filter；
- done count / progress percentage；
- retrospective draft lookup；
- latest run lookup；
- active-project task pool；
- per-task dependency/comment filters；
- `projectCard` local JSX variable。

必须留 HomePage：scope/selected routing、selected-content new-task defaults、dependency analysis、timeline construction、schedule suggestion selection、direct href construction。

## 14. Mechanical DOM / form contract

Projects section 本体静态 contract：

| Metric | Count |
|---|---:|
| top-level root | 1 |
| lowercase/native element openings | 126 |
| className attrs | 53 |
| direct Link occurrences | 4 |
| direct form openings | 7 |
| direct action attrs | 7（6 unique） |
| direct hidden inputs | 12 |
| direct aria attrs | 3 |
| details / summary | 2 / 2 |
| FormDialog call sites | 2 |
| PersonalTaskCard map call site | 1 |
| EmptyState call sites | 2 |

动态 leaf 不应机械加总进 root 静态数量：每张 full `PersonalTaskCard` 自身保留 122 个 native openings、51 个 className attrs、2 个 Link、7 个 form、18 个 hidden input、5 个 aria、1 个 details/summary，以及 9 个 task action dependencies；`NewTaskDialog` 继续由 FormDialog + TaskEditorForm展开。

Phase 4.3B 必须对 section 本体的 tag/class/id/aria/Link/form/action/hidden/details/component sequence 做迁移前后静态比较，同时确认三个 leaf 文件没有修改。

## 15. Visual and interaction protection audit

现有 Personal Projects PNG：

- `390×844`；
- `1440×900`；
- 1024 intentionally matrix-skipped。

当前 deterministic fixture SHA-256：`927d20544666e21ea1caa11f80db559ea793e5c593dd577e4ba830d3b084816e`。它包含：

- active project：1；
- waiting project：1；
- closing/done/archived project：0；
- active/waiting scope tabs 与两个 project tabs；
- active selected project + two full TaskCards；
- one dependency but no date-conflict suggestion；
- one proposed run attached to the waiting project's task；
- retrospective drafts：0。

当前 screenshot 默认只渲染 selected active project。已有 runtime assertion 只额外确认 full TaskCard visible，因此不能声称 closing/done/archived、closeout、history/reopen、retrospective 或 schedule-suggestion branches 已有 browser coverage。

Phase 4.3B 应在现有 Personal Projects 390/1440 case 中增加但不增加 snapshot：

1. heading `项目推进`；
2. `.timeline-board`；
3. `.project-scope-tabs`；
4. active `.project-tab` 与 selected `.project-card`；
5. full `PersonalTaskCard`；
6. real click 打开/关闭 `+ 新建项目` dialog；
7. real click 打开/关闭 `+ 新建任务` dialog；
8. 导航 deterministic waiting project route，确认 waiting project/full card/proposed-run link；
9. 不提交任何 form，不执行 Server Action write。

因为 fixture 没有 closing/done/archived，本轮不制造这些状态，也不把缺口伪装成已覆盖。它们在 4.3B 依赖静态 mechanical contract + 全量 snapshot；未来 fixture 自然具备状态时再添加 closeout/history/reopen assertions。该缺口提高风险，但不构成机械搬迁 blocker。

## 16. Risk assessment

| Surface | Risk | Evidence / handling |
|---|---|---|
| project scope | MEDIUM | derivation固定且留 HomePage；四个 scope href需精确 map |
| project selection | HIGH | explicit project、focus task、scope override、fallback 顺序必须原样保留 |
| ProjectTimeline | MEDIUM | existing Client leaf；construction留 HomePage，组件本身不改 |
| dependency suggestions | HIGH | analysis/action contract明确，但 fixture无渲染覆盖 |
| project forms/actions | HIGH | 7 direct action attrs，必须逐项静态比对 |
| retrospective | HIGH | 跨 Knowledge、workspaceId gate、fixture无 done/draft覆盖 |
| PersonalTaskCard | MEDIUM | leaf 已独立且 active full-card visual/runtime受保护 |
| href maps | HIGH | 五类 direct href；bounded map可无行为变化替代 |

**BLOCKER COUNT: 0**

High Risk 表示 4.3B 必须严格机械执行和比对，不等于必须继续拆分或 HOLD。

## 17. Expected Phase 4.3B change set

推荐仅修改：

1. `app/page.js`；
2. `components/personal-workspace/PersonalProjectsView.js`；
3. `tests/visual/visual-baseline.visual.spec.mjs`（runtime assertions only；不更新 snapshot）；
4. `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`；
5. `docs/CODEX_RESULT.md`。

**NEW SHARED LEAF: NONE**

不预期修改：CSS、actions、lib、database、migration、snapshots、PersonalTodayView、PersonalTaskCard、NewTaskDialog、EmptyState、PersonalReviewView、PersonalContentView、PersonalRunsView。

如 4.3B 发现必须修改这些冻结项或产品行为才能拆，应停止并报告 HOLD，不扩大 scope。

## 18. Audit verification

- `npm test`: `117/117 PASS`
- `npm run build`: `PASS`
- `npm run test:browser`: `15/15 PASS`
- `npm run test:visual`: `42 passed / 12 matrix skipped`
- PNG baseline: `38`, diff `0`, snapshot update `NONE`
- computed-style contracts: `6`, all PASS
- runtime pageerror / console error / ReferenceError / horizontal overflow: `0`
- product source / test / CSS / action / lib / database / migration modification: `NONE`

五个 CSS SHA-256 保持：

- globals: `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`
- foundation: `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`
- Light OS: `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`
- Company Pilot: `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`
- IA overrides: `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`

## Final decision

**PHASE 4.3A VERDICT: READY FOR EXTRACTION**

**RECOMMENDED PHASE 4.3B BOUNDARY:** one Server Component owning the complete current Projects section, with HomePage retaining all routing/selection/derived planning and direct href construction.

**NEW REQUIRED SHARED LEAVES: NONE**

Phase 4.3B is not executed by this audit.
