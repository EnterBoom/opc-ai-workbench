# Phase 4.2A — Personal Today Extraction Contract Audit

日期：2026-08-24

Branch：`codex/opc-role-work-loop-ui`

Base / audited HEAD：`168b97c6ed1188560698293283afc7a75740311a`

## Verdict

**PHASE 4.2A VERDICT: READY FOR EXTRACTION**

Personal Today 可以在 Phase 4.2B 做有界机械提取，但不能只剪切两段 JSX。`TaskCard`、`NewTaskDialog` 和 `EmptyState` 仍定义在 `app/page.js`，且同时被 Today 与 Projects/其他 View 使用；它们必须在 Phase 4.2B 内先机械移动到明确 leaf 文件，避免新 View 反向 import `app/page.js`。

**RECOMMENDED PHASE 4.2B BOUNDARY:** 单个 `PersonalTodayView` 同时拥有 Personal Hero 与 `#today` section；`TopNav`、notice、Personal scope banner、数据读取和所有 HomePage orchestration 留在 `app/page.js`。

**REQUIRED LEAF EXTRACTIONS BEFORE/IN 4.2B:**

1. `components/personal-workspace/PersonalTaskCard.js`
2. `components/personal-workspace/NewTaskDialog.js`
3. `components/personal-workspace/EmptyState.js`

这三个 leaf 的路径和消费者都已确定，不需要改变产品行为、数据语义或 Server Action contract，因此不构成 HOLD 理由。

## 1. Accurate render boundary

当前准确边界位于 `app/page.js:684–825`，共 `142` 行，由两个相邻 sibling 构成：

- Hero：`684–718`，35 行；root 为 `<section className="opc-hero" hidden={currentView !== "today"}>`。
- Today：`720–825`，106 行；root 为 `<section id="today" className="workspace-section" hidden={currentView !== "today"}>`。

以下内容不属于 Today View，必须保留在 HomePage shell：

- `TopNav`；
- action feedback / notice；
- `<section className="scope-banner personal">`；
- Projects 及后续 View dispatch；
- backend selection、workspace selection、searchParams 与 dashboard loading。

Phase 4.2B 的组件应返回一个 Fragment，内部依次输出 Hero、Today 两个 section，保持当前 sibling 顺序和两处独立 `hidden` 属性。

## 2. Hero boundary decision

结论：**Hero 与 `#today` 必须由同一个 `PersonalTodayView` 拥有。**

证据：

- 二者仅在 `currentView === "today"` 时可见，且使用完全相同的 hidden condition；
- Hero 展示 Today 的完成数、待推进数、到期数、项目数、待复盘数与待验收数，不是全局 shell；
- Hero 的 `WorkspaceTools` / `NewTaskDialog` 与 Today 主体共享 active projects、members、workspaceId 与 route contract；
- 拆成 Hero + View 不会减少数据依赖，只会重复 hidden、props 分组和组件接线。

因此不建议创建 `PersonalTodayHero`。Scope banner 仍属于 shell，不随 Today 移动。

## 3. Dependency inventory

分类：A = raw state；B = HomePage derived state；C = href/navigation；D = display label；E = constant/helper；F = component dependency。

| Dependency | Category | Current use | Phase 4.2B ownership |
|---|---|---|---|
| `currentView` | B | Hero/Today hidden | HomePage 转为单一 `hidden` prop；View 将同一值写到两个 root |
| `greetingName` | D | Hero h1 | HomePage 继续根据 workspace bundle/state 计算 |
| `todayLabel` | D | Hero date label | HomePage 继续计算，避免 View 新增 clock/orchestration |
| `completedTasks` | B | Hero completed count | HomePage 继续计算 |
| `state.tasks.length` | A | Hero total count | 传 `tasks`，View 只读取 `.length` |
| `workspaceToolsProps` | B/F | WorkspaceTools search/notification/action | HomePage 保持原对象并直接传入 |
| `activeProjects` | B | NewTaskDialog、metrics、progress rows | HomePage 继续计算；放入明确 `projects.active` |
| `closingProjects` | B | metric/attention | HomePage 继续计算；放入 `projects.closing` |
| `state.projects` | A | focus task project lookup | 传入 `projects.all`；不可只传 active，否则会改变非 active 项目标签 |
| `defaultProjectId` | B | NewTaskDialog | HomePage 保持现有 project-scope/searchParams 计算 |
| `workspaceId` | A/C | dialogs、planning、routes | 保持 flat prop |
| `state.members` | A | NewTaskDialog | 传入 `members`，不传整个 state |
| `openTaskCount` | B | Hero metric | HomePage 继续计算 |
| `today` | B | overdue/due/waiting/recommended | 保持 `getOpcDashboard` 结果原样传入；View 不重建 dashboard |
| `knowledgeReviewCount` | B | Hero metric | HomePage 继续计算 |
| `reviewKind` | B/C | knowledge-review href | 不传；由 HomePage 吸收到 `todayHrefs.knowledgeReview` |
| `proposedRuns` | B | Hero/attention counts | HomePage 继续计算 |
| `todayFocusTasks` | B | compact TaskCard list | HomePage 保持当前合并顺序与 `.slice(0, 5)` |
| `todayFocusTotal` | B | “还有 N 项” | HomePage 继续计算，避免改变候选池语义 |
| `firstProposedRun` | B | attention focus href | HomePage 继续计算；放入 `runs.firstProposed` |
| `taskHref` | C | overdue/waiting attention | 不传 function；改为读取 HomePage 预计算的 `todayHrefs.taskById` |
| `monthCalendar` | B | DashboardPlanningBoard | HomePage 继续调用 `buildMonthCalendar` |
| `timeline` | B | DashboardPlanningBoard | HomePage 继续调用 `buildProjectTimeline` |
| `recentRuns` | B | recent Codex list | HomePage 保持 `.slice(0, 5)`；放入 `runs.recent` |
| `state.tasks` | A | focus cards、project progress、run lookup | 传 `tasks`，不传整个 state |
| `RUN_STATUS_LABELS` | E | recent-run label | 当前只剩 Today 消费；可随 View 机械移动为 local constant |
| `TASK_STATUS_LABELS` | E | TaskCard/planning/Projects timeline | 与 `PersonalTaskCard` 一起导出，HomePage/Today 直接 import |
| `projectFor` | E | focus-card project lookup | 当前仅 Today 使用；可随 View 移动为 file-local pure helper |
| project progress calculation | B/local | active project rows | 当前就在 JSX map 内，属于 presentation derivation，随 JSX 移动 |
| run task lookup | A/local | recent run title | 当前就在 JSX map 内，随 JSX 移动 |
| `opcHref` | C | all Today links | 必须留在 HomePage；不得复制或变成 generic route builder |
| `Link` | F | 14 direct links | View 直接 import `next/link` |
| `WorkspaceTools` | F | Hero tool surface | View 直接 import existing component |
| `DashboardPlanningBoard` | F | planning panel | View 直接 import existing Client Component |
| `TaskCard` | F | compact focus tasks | 必须先/同步提取共享 leaf |
| `NewTaskDialog` | F | Hero create-task entry | 必须先/同步提取共享 leaf |
| `EmptyState` | F | project/run empty states | 必须先/同步提取共享 leaf |

HomePage 不应移动的计算包括：`getOpcDashboard`、`getWorkspaceBundle`、backend selection、workspace selection、project scope routing、knowledge orchestration、calendar/timeline construction、focus candidate selection和全局 search/notification assembly。

View 内可安全保留的只有当前 JSX 已有的展示派生：task→project lookup、project completion percentage、run→task lookup、数组长度和 label fallback。

## 4. Server Action and interactive boundary

Personal Today 两个 root 内直接 `<form>` 数为 `0`，直接 `action={...}` 数为 `0`。`PersonalTodayView` 不需要直接 import `app/actions.js`。

| Surface | Interaction/action | Contract decision |
|---|---|---|
| `WorkspaceTools` | Client search/menu；`workspaceToolsProps.markReadAction` 指向 `markOpcNotificationsReadAction` | props 对象从 HomePage 原样透传，不改 action |
| `NewTaskDialog` | `createOpcTaskAction`；`suggestOpcTaskStructureAction` 经 `TaskEditorForm` 使用 | leaf 直接 import 既有 actions；不建 wrapper action |
| compact `TaskCard` in Today | 当前 compact 分支只渲染项目跳转 Link，不渲染编辑/forms | 视觉/DOM保持；共享 leaf 仍保留完整 Projects 分支 |
| full `TaskCard` in Projects | structure/checklist/metric/schedule/dependency/comment/update/run actions | 全部随 `PersonalTaskCard` 原函数体机械移动并直接 import |
| `DashboardPlanningBoard` | Client localStorage/tab interaction，无 Server Action | 直接 import，props 不变 |

`TaskCard` 需要直接 import 的既有 action 集合为：`structureOpcTaskAction`、`suggestOpcTaskStructureAction`、`toggleOpcTaskChecklistAction`、`updateOpcTaskMetricAction`、`updateOpcTaskScheduleAction`、`upsertOpcTaskDependencyAction`、`addOpcCommentAction`、`updateOpcTaskAction`、`runOpcTaskAction`。Phase 4.2B 不得改其中任何 wiring。

## 5. Href contract

不建议把 `opcHref` 传成 function，也不建议创建 GenericRouteBuilder。推荐 HomePage 构造一个只服务 Today 的有限对象：

```js
const todayHrefs = {
  projects: opcHref(workspaceId, "projects"),
  activeProjects: opcHref(workspaceId, "projects", { scope: "active" }),
  closingProjects: opcHref(workspaceId, "projects", { scope: "closing" }),
  newTask: opcHref(workspaceId, "projects", { create: "task" }),
  knowledgeReview: opcHref(workspaceId, "knowledge", { review: reviewKind }),
  runs: opcHref(workspaceId, "runs"),
  taskById: Object.fromEntries(state.tasks.map((task) => [
    task.id,
    `${opcHref(workspaceId, "projects", { task: task.id })}#task-${task.id}`
  ])),
  projectById: Object.fromEntries(activeProjects.map((project) => [
    project.id,
    opcHref(workspaceId, "projects", { project: project.id })
  ])),
  runById: Object.fromEntries(state.runs.map((run) => [
    run.id,
    `${opcHref(workspaceId, "runs", { run: run.id })}#run-${run.id}`
  ]))
};
```

这是 6 个 scalar route + 3 个 ID map，不是全站 registry。它精确替代当前 14 个 Link occurrence 和 `taskHref` function；空 task 继续 fallback 到 `todayHrefs.projects`。

提取 `PersonalTaskCard` 时，不把 `opcHref` 复制进去。为 leaf 增加两个显式 display href props：

- `projectTaskHref`：compact 分支的“去项目推进”；
- `latestRunHref`：full Projects 分支的待验收产物链接。

Projects consumer 继续由 HomePage 用原 `opcHref` 计算这两个值。

## 6. Props design

### Option A — many flat props

可工作但需要约 25 个 flat props，Hero、focus、projects、runs、planning 关系不可读。可测试但不推荐。

### Option B — explicit bounded domain/display objects

**推荐。** 保留真实 domain arrays，同时把已经存在的相关 display values 分组；不改变数据模型。

```js
export function PersonalTodayView({
  hidden,
  hero,
  today,
  focus,
  projects,
  tasks,
  members,
  runs,
  planning,
  todayHrefs,
  workspaceId,
  workspaceToolsProps,
})
```

精确 shape：

```js
hero = {
  greetingName,
  todayLabel,
  completedTasks,
  openTaskCount,
  knowledgeReviewCount,
  proposedRuns,
};

focus = { tasks: todayFocusTasks, total: todayFocusTotal };

projects = {
  all: state.projects,
  active: activeProjects,
  closing: closingProjects,
  defaultProjectId,
};

runs = {
  recent: recentRuns,
  firstProposed: firstProposedRun,
};

planning = { monthCalendar, timeline };
```

`tasks` 与 `members` 保持 raw arrays；`today` 保持 dashboard 已产出的对象。`hero`、`focus`、`projects`、`runs`、`planning` 和 `todayHrefs` 都是有限、命名明确的 View contract，不是一个 `{ ...everything }` giant viewModel。

### Option C — one giant viewModel

不推荐。它只会隐藏 HomePage 仍然承担的 orchestration，并演变成新的 dependency hub。

## 7. Shared leaf decisions

### PersonalTaskCard — required

- 当前定义：`app/page.js:145–328`。
- Consumers：Today compact（`734`）与 Projects full（`1034`）。
- 决策：Phase 4.2B 同 commit 机械移动完整函数体、`METRIC_OPERATORS`、`metricMet` 到 `PersonalTaskCard.js`。
- `TASK_STATUS_LABELS` 可由该 leaf 导出，供 HomePage planning/Projects 和 Today 共用。
- 不允许 Today View import `app/page.js`，也不允许把 TaskCard 变成 Today 私有组件。

### NewTaskDialog — required

- 当前定义：`app/page.js:334–362`。
- Consumers：Today Hero（`692`）与 Projects（`865`）。
- 决策：完整移动到 `components/personal-workspace/NewTaskDialog.js`；props 与两个 action wiring 不变。

### EmptyState — required small leaf

- 当前定义：`app/page.js:330–332`。
- Consumers：NewTaskDialog、Today、Projects、Knowledge，共 7 个 call sites。
- 决策：移动到 `components/personal-workspace/EmptyState.js`，所有 JSX call sites 保持 `<EmptyState>`，不复制实现、不建 `shared.js`。

### Other dependencies

- `WorkspaceTools`：已有稳定 Client Component，MANAGEABLE。
- `DashboardPlanningBoard`：已有稳定 Client Component，MANAGEABLE。
- `projectFor`：Today-only pure helper，可 file-local move。
- `RUN_STATUS_LABELS`：Today-only constant，可 file-local move。

## 8. DOM mechanical contract

### Hero contract

- Root：`section.opc-hero`，无 id，`hidden={hidden}`。
- 35 source lines；19 lowercase DOM openings；9 className attrs。
- Heading：一个 h1，`你好，{greetingName}`。
- `WorkspaceTools`：1。
- `NewTaskDialog`：1。
- Metric links：4，顺序固定为待推进任务、进行中项目、待收尾项目、知识待确认。
- Direct forms/actions：0/0。
- Direct aria：1（`metric-grid` label）。

### Today section contract

- Root：`section#today.workspace-section`，`hidden={hidden}`。
- 106 source lines；68 lowercase DOM openings；37 className attrs。
- Major panels 顺序：dashboard execution grid（今日重点 + 需要留意）→ DashboardPlanningBoard → today context grid（项目进展 + 近期 Codex 执行）。
- `TaskCard` call site：1 个 map call，实际数量为 `todayFocusTasks.length`，上限继续由 HomePage `.slice(0, 5)` 决定；必须保留 `compact`。
- `DashboardPlanningBoard`：1，props 顺序/值保持 monthCalendar、timeline、task status labels、workspaceId、projectsHref。
- Direct Link occurrences：10；Hero + Today 合计 14。
- Direct forms/actions：0/0。
- Direct aria：7；Hero + Today 合计 8。
- EmptyState call sites：2。
- Headings：今日重点、需要留意、项目进展、近期 Codex 执行；planning heading 在 child 内。

Phase 4.2B 必须静态比较 element/class/id/aria/Link/component occurrence 序列，并以 38 张 PNG diff 0 作为最终 DOM/visual acceptance。

## 9. Existing protection and minimal Phase 4.2B additions

当前保护：

- Personal Today PNG：390×844、1024×768、1440×900；
- Personal computed contract：shell、hero、focus card、primary new-task button；
- visual `afterEach`：pageerror、console error、ReferenceError、horizontal overflow；
- `npm run test:browser`：Team 三档、390 Task Drawer pointer click 与 role/settings regression；它当前不直接打开 Personal Today。

现有视觉保护足以防止大部分 DOM/CSS漂移，但当前 Personal Today runtime assertion 只验证 `.opc-hero` 和 `#today`。Phase 4.2B 应在现有同一个三档 visual case 内增加：

1. greeting h1（`/^你好，/`）可见；
2. “今日重点”可见；
3. `.dashboard-planning-panel` / “计划视图”可见；
4. “项目进展”可见；
5. “近期 Codex 执行”可见；
6. “＋ 新建任务”按钮真实 click，`新建任务` dialog 打开后真实 close；截图前恢复关闭状态。

不需要新增 snapshot，也不需要扩大 computed-style JSON。

## 10. Risk classification

| Dependency | Risk | Verdict | Required handling |
|---|---|---|---|
| `TaskCard` local to page + shared by Projects | High | BLOCKER to naive JSX-only move; manageable overall | 先/同步提取 PersonalTaskCard，更新两处 consumer |
| `NewTaskDialog` local to page + shared by Projects | High | BLOCKER to naive JSX-only move; manageable overall | 先/同步提取 leaf，action wiring不变 |
| `EmptyState` local to page | Medium | BLOCKER to clean import boundary; trivial | 提取 3-line leaf，更新 imports only |
| `opcHref` / `taskHref` | High | MANAGEABLE | HomePage 预计算 exact todayHrefs；不传 function、不复制 helper |
| `WorkspaceTools` + mark-read action | Medium | MANAGEABLE | 原 `workspaceToolsProps` 透传 |
| `DashboardPlanningBoard` Client boundary | Medium | MANAGEABLE | 直接 import，props 不变 |
| `timeline` / `monthCalendar` | Medium | MANAGEABLE | HomePage 保持计算，View render only |
| Today focus selection | Medium | MANAGEABLE | HomePage 保留合并顺序和上限 |
| `TASK_STATUS_LABELS` ownership | Low | MANAGEABLE | 随 PersonalTaskCard 导出，避免重复 |
| canonical fixture absolute path | Test environment | MANAGEABLE / pre-existing | 使用相同 fixture/env；不更新 snapshot，不混 portability fix |

没有发现需要改业务行为、action contract、CSS 或数据模型才能完成提取的 blocker。

## 11. Proposed Phase 4.2B change set

推荐单个 bounded mechanical implementation commit 修改：

1. `app/page.js`
2. `components/personal-workspace/PersonalTodayView.js`
3. `components/personal-workspace/PersonalTaskCard.js`
4. `components/personal-workspace/NewTaskDialog.js`
5. `components/personal-workspace/EmptyState.js`
6. `tests/visual/visual-baseline.visual.spec.mjs`（只增加 runtime assertions，不更新 snapshot）
7. `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`
8. `docs/CODEX_RESULT.md`

不预期修改 CSS、actions、lib、database、migration、visual snapshots、Personal Review/Content/Runs files。若实现时发现必须修改其中任一项，应停止并把 Phase 4.2B 标记 HOLD，不在 mechanical commit 内扩大范围。

建议 commit 内顺序：先移动 EmptyState → NewTaskDialog → PersonalTaskCard 并修复现有 Projects imports，再移动 Hero + Today 到 PersonalTodayView，最后添加 runtime assertions。不要把 leaf extraction 另行演变成 shared framework。

## 12. Audit verification

- `npm test`: `117/117 PASS`
- `npm run build`: `PASS`
- `npm run test:browser`: `15/15 PASS`
- `npm run test:visual`: `42 passed / 12 matrix skipped`
- PNG baseline: `38`, diff `0`, snapshot update `NONE`
- computed-style contracts: `6`, all PASS
- Personal fixture SHA-256: isolated/canonical both `927d20544666e21ea1caa11f80db559ea793e5c593dd577e4ba830d3b084816e`
- Runtime errors / ReferenceError / horizontal overflow: `0`
- Product source modification: `NONE`
- CSS / action / lib / database / migration modification: `NONE`

五个 CSS SHA-256 保持：

- globals: `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`
- foundation: `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`
- Light OS: `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`
- Company Pilot: `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`
- IA overrides: `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`

## Final decision

**PHASE 4.2A VERDICT: READY FOR EXTRACTION**

**RECOMMENDED PHASE 4.2B BOUNDARY:** one Server Component owning `opc-hero` + `#today`, with HomePage retaining all data/orchestration and precomputed Today hrefs.

**REQUIRED LEAF EXTRACTIONS BEFORE/IN 4.2B:** `PersonalTaskCard.js`, `NewTaskDialog.js`, `EmptyState.js`.

Phase 4.2B is not executed by this audit.
